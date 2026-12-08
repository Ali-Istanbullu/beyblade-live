export type Team = "red" | "blue";

export const TEAMS: readonly Team[] = ["red", "blue"] as const;

/** G3: sohbette takım seçtiren kelimeler (küçük harfe çevrilmiş metinle karşılaştırılır). */
export const TEAM_KEYWORDS: Record<Team, readonly string[]> = {
  red: ["kırmızı", "kirmizi"],
  blue: ["mavi"],
};

export type RoundStatus = "idle" | "running" | "finished";

export interface TeamState {
  speed: number;
}

/** Game-server'ın saniyede 20 kez (F4) overlay'e ve admin'e gönderdiği durum. */
export interface GameState {
  roundId: string | null;
  status: RoundStatus;
  /** Turun biteceği an (epoch ms); tur yoksa null. */
  endsAt: number | null;
  /** Tur bittiyse yeni turun başlayacağı an (K21); otomatik başlatma kapalıysa null. */
  nextRoundAt: number | null;
  teams: Record<Team, TeamState>;
}

/** K24: kişi+takım başına bir satır; takım değiştiren biri iki satırda görünebilir. */
export interface LeaderboardEntry {
  userId: string;
  nickname: string;
  team: Team;
  /** F3: kişinin takımına kazandırdığı toplam hız. */
  points: number;
}

/** G10: ekranda öne çıkarılacak katkı. */
export interface Highlight {
  kind: "gift" | "chat";
  team: Team;
  nickname: string;
  giftName?: string;
  /** Bu katkının takıma kazandırdığı hız. */
  gain: number;
}

export interface RoundResult {
  roundId: string;
  winner: Team | null;
  finalSpeeds: Record<Team, number>;
}

/** K22: overlay'deki lider tablosunda gösterilen kişi sayısı. */
export const LEADERBOARD_SIZE = 5;

/** K21: tur bitince sonuç ekranının kalma süresi. */
export const INTERMISSION_SEC = 20;
