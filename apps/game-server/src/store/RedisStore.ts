import { Redis } from "ioredis";
import {
  CONFIG_KEY,
  DEFAULT_CONFIG,
  DEFAULT_PRESENTATION,
  PRESENTATION_KEY,
  ROUND_SNAPSHOT_KEY,
  SIMULATOR_CHANNEL,
  roundScoreKey,
  roundUsersKey,
  type GameConfig,
  type LeaderboardEntry,
  type PresentationSettings,
  type SimulatorCommand,
  type Team,
} from "@beyblade/shared";
import type { EngineSnapshot, ScoreDelta } from "../engine/GameEngine.js";

export class RedisStore {
  constructor(private readonly redis: Redis) {}

  async loadConfig(): Promise<GameConfig> {
    const raw = await this.redis.get(CONFIG_KEY);
    return { ...DEFAULT_CONFIG, ...(raw ? (JSON.parse(raw) as Partial<GameConfig>) : {}) };
  }

  async saveConfig(config: GameConfig): Promise<void> {
    await this.redis.set(CONFIG_KEY, JSON.stringify(config));
  }

  async loadPresentation(): Promise<PresentationSettings> {
    const raw = await this.redis.get(PRESENTATION_KEY);
    return raw ? { ...DEFAULT_PRESENTATION, ...(JSON.parse(raw) as Partial<PresentationSettings>) } : DEFAULT_PRESENTATION;
  }

  async savePresentation(settings: PresentationSettings): Promise<void> {
    await this.redis.set(PRESENTATION_KEY, JSON.stringify(settings));
  }

  async loadSnapshot(): Promise<EngineSnapshot | null> {
    const raw = await this.redis.get(ROUND_SNAPSHOT_KEY);
    return raw ? (JSON.parse(raw) as EngineSnapshot) : null;
  }

  async saveSnapshot(snapshot: EngineSnapshot): Promise<void> {
    await this.redis.set(ROUND_SNAPSHOT_KEY, JSON.stringify(snapshot));
  }

  /**
   * G11: canlı lider tablosu sorted set'te tutulur.
   * K24: üye anahtarı kişi+takım; takım değiştiren kişinin her takımdaki katkısı ayrı satırdır.
   */
  async addScore(roundId: string, delta: ScoreDelta): Promise<void> {
    const member = `${delta.userId}|${delta.team}`;
    await this.redis
      .multi()
      .zincrby(roundScoreKey(roundId), delta.points, member)
      .hset(roundUsersKey(roundId), member, JSON.stringify({ userId: delta.userId, nickname: delta.nickname, team: delta.team }))
      .exec();
  }

  /** limit verilmezse turun tüm katılımcıları (tur sonunda PostgreSQL'e yazmak için). */
  async topScores(roundId: string, limit?: number): Promise<LeaderboardEntry[]> {
    const stop = limit === undefined ? -1 : limit - 1;
    const flat = await this.redis.zrevrange(roundScoreKey(roundId), 0, stop, "WITHSCORES");
    if (flat.length === 0) return [];

    const members: string[] = [];
    const points: number[] = [];
    for (let i = 0; i < flat.length; i += 2) {
      members.push(flat[i]!);
      points.push(Number(flat[i + 1]));
    }
    const infos = await this.redis.hmget(roundUsersKey(roundId), ...members);
    return members.map((member, i) => {
      const info = infos[i] ? (JSON.parse(infos[i]!) as { userId: string; nickname: string; team: Team }) : null;
      const [userId = member, team = "red"] = member.split("|") as [string, Team];
      return { userId: info?.userId ?? userId, nickname: info?.nickname ?? userId, team: info?.team ?? team, points: points[i]! };
    });
  }

  /** Komutu alan dinleyici sayısını döndürür; 0 ise ingest simülatör modunda değildir. */
  async publishSimulatorCommand(command: SimulatorCommand): Promise<number> {
    return this.redis.publish(SIMULATOR_CHANNEL, JSON.stringify(command));
  }

  /** Simülatör kanalını dinleyen var mı? `npm run live` (ingest --tiktok) iken yoktur. */
  async simulatorListening(): Promise<boolean> {
    const [, count] = (await this.redis.pubsub("NUMSUB", SIMULATOR_CHANNEL)) as [string, number];
    return Number(count) > 0;
  }
}
