import {
  giftUnitGain,
  INTERMISSION_SEC,
  TEAMS,
  type GameConfig,
  type GameEvent,
  type GameState,
  type Highlight,
  type RoundResult,
  type RoundStatus,
  type Team,
} from "@beyblade/shared";
import { detectTeam } from "./teamKeyword.js";

interface Contributor {
  nickname: string;
  team: Team;
  points: number;
}

/** Redis'e yazılıp geri okunabilen tam durum (M20). */
export interface EngineSnapshot {
  roundId: string | null;
  status: RoundStatus;
  endsAt: number | null;
  nextRoundAt: number | null;
  speeds: Record<Team, number>;
  /** K20: takım seçimi turlar arasında korunur. */
  userTeams: [string, Team][];
  lastCommentAt: [string, number][];
  /** Bu turda katkı yapanlar, kişi+takım bazında (M21 için takım başı sayı, K24). */
  contributors: [string, Contributor][];
}

export interface ScoreDelta {
  userId: string;
  nickname: string;
  team: Team;
  points: number;
}

export interface EventEffect {
  score: ScoreDelta;
  highlight: Highlight;
}

export interface TickResult {
  ended?: RoundResult;
  /** K21 arası bitti ve otomatik başlatma açık: çağıran yeni turu başlatmalı. */
  startNextRound?: boolean;
}

/**
 * Oyunun tüm kuralları burada; I/O yok, zaman dışarıdan verilir. Bu sayede test edilebilir.
 */
export class GameEngine {
  private roundId: string | null = null;
  private status: RoundStatus = "idle";
  private endsAt: number | null = null;
  private nextRoundAt: number | null = null;
  private speeds: Record<Team, number> = { red: 0, blue: 0 };
  private readonly userTeams = new Map<string, Team>();
  private readonly lastCommentAt = new Map<string, number>();
  private readonly contributors = new Map<string, Contributor>();
  private lastTickAt: number | null = null;

  constructor(snapshot?: EngineSnapshot) {
    if (!snapshot) return;
    this.roundId = snapshot.roundId;
    this.status = snapshot.status;
    this.endsAt = snapshot.endsAt;
    this.nextRoundAt = snapshot.nextRoundAt;
    this.speeds = { ...snapshot.speeds };
    snapshot.userTeams.forEach(([k, v]) => this.userTeams.set(k, v));
    snapshot.lastCommentAt.forEach(([k, v]) => this.lastCommentAt.set(k, v));
    snapshot.contributors.forEach(([k, v]) => this.contributors.set(k, { ...v }));
  }

  get currentRoundId(): string | null {
    return this.roundId;
  }

  get isRunning(): boolean {
    return this.status === "running";
  }

  startRound(roundId: string, now: number, config: GameConfig): void {
    this.roundId = roundId;
    this.status = "running";
    this.endsAt = now + config.roundDurationSec * 1000;
    this.nextRoundAt = null;
    this.speeds = { red: 0, blue: 0 };
    this.contributors.clear();
    this.lastCommentAt.clear();
    this.lastTickAt = now;
  }

  /** Admin turu erken bitirir; otomatik yeni tur planlanmaz. */
  stopRound(): RoundResult | null {
    if (this.status !== "running") return null;
    const result = this.finish();
    this.nextRoundAt = null;
    return result;
  }

  handle(event: GameEvent, now: number, config: GameConfig): EventEffect | null {
    if (event.type === "chat") {
      const selected = detectTeam(event.text);
      if (selected) this.userTeams.set(event.userId, selected);
    }
    if (this.status !== "running") return null;

    if (event.type === "chat") {
      // M22: takım seçen mesaj dahil her yorum, bekleme süresine tabi olarak puan verir.
      const team = this.userTeams.get(event.userId);
      if (!team) return null;
      const last = this.lastCommentAt.get(event.userId);
      if (last !== undefined && now - last < config.commentCooldownMs) return null;
      this.lastCommentAt.set(event.userId, now);
      return this.apply(event.userId, event.nickname, team, config.commentSpeedGain, { kind: "chat" });
    }

    // G4: takım seçmemiş kişinin hediyesi geride olan takıma gider.
    const team = this.userTeams.get(event.userId) ?? this.trailingTeam();
    // F1: artış = min(tabanArtış × elmas × adet, hediye başına üst sınır); Gül gibi istisnalar giftOverrides'tan.
    const gain = Math.min(giftUnitGain(config, event.giftName, event.diamondCount) * event.count, config.perGiftCap);
    return this.apply(event.userId, event.nickname, team, gain, { kind: "gift", giftName: event.giftName });
  }

  tick(now: number, config: GameConfig): TickResult {
    const dtSec = this.lastTickAt === null ? 0 : Math.max(now - this.lastTickAt, 0) / 1000;
    this.lastTickAt = now;

    if (this.status === "running") {
      // G6: sabit oranda düşüş, sıfırın altına inmez.
      for (const team of TEAMS) {
        this.speeds[team] = Math.max(this.speeds[team] - config.decayPerSecond * dtSec, 0);
      }
      if (this.endsAt !== null && now >= this.endsAt) {
        const ended = this.finish();
        this.nextRoundAt = config.autoStartNextRound ? now + INTERMISSION_SEC * 1000 : null;
        return { ended };
      }
      return {};
    }

    if (this.status === "finished" && this.nextRoundAt !== null && now >= this.nextRoundAt) {
      this.nextRoundAt = null;
      return { startNextRound: true };
    }
    return {};
  }

  state(): GameState {
    return {
      roundId: this.roundId,
      status: this.status,
      endsAt: this.endsAt,
      nextRoundAt: this.nextRoundAt,
      teams: { red: { speed: this.speeds.red }, blue: { speed: this.speeds.blue } },
    };
  }

  snapshot(): EngineSnapshot {
    return {
      roundId: this.roundId,
      status: this.status,
      endsAt: this.endsAt,
      nextRoundAt: this.nextRoundAt,
      speeds: { ...this.speeds },
      userTeams: [...this.userTeams],
      lastCommentAt: [...this.lastCommentAt],
      contributors: [...this.contributors],
    };
  }

  private apply(
    userId: string,
    nickname: string,
    team: Team,
    gain: number,
    highlight: Pick<Highlight, "kind" | "giftName">,
  ): EventEffect | null {
    if (gain <= 0) return null;
    this.speeds[team] += gain;

    // F3: katkı puanı = takıma kazandırılan hız.
    // K24: katkı yapıldığı takımda kalır; takım değiştirmek eski katkıyı taşımaz.
    const key = `${userId}|${team}`;
    const c = this.contributors.get(key) ?? { nickname, team, points: 0 };
    c.nickname = nickname;
    c.points += gain;
    this.contributors.set(key, c);

    return {
      score: { userId, nickname, team, points: gain },
      highlight: { ...highlight, team, nickname, gain },
    };
  }

  /** G4 + M21: düşük hızlı takım; eşitse katkıcısı az olan; o da eşitse kırmızı. */
  private trailingTeam(): Team {
    if (this.speeds.red !== this.speeds.blue) return this.speeds.red < this.speeds.blue ? "red" : "blue";
    let red = 0;
    let blue = 0;
    for (const c of this.contributors.values()) c.team === "red" ? red++ : blue++;
    return blue < red ? "blue" : "red";
  }

  private finish(): RoundResult {
    this.status = "finished";
    const { red, blue } = this.speeds;
    // K19: tam eşitlikte berabere.
    const winner: Team | null = red === blue ? null : red > blue ? "red" : "blue";
    return { roundId: this.roundId!, winner, finalSpeeds: { red, blue } };
  }
}
