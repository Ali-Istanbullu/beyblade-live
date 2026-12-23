import type { GameConfig } from "./config.js";
import type { GameState, Highlight, LeaderboardEntry, RoundResult } from "./game.js";
import type { Announcement, PresentationSettings } from "./presentation.js";

/** Socket.IO (M9): game-server → overlay / admin */
export interface ServerToClientEvents {
  state: (state: GameState) => void;
  highlight: (highlight: Highlight) => void;
  leaderboard: (entries: LeaderboardEntry[]) => void;
  roundEnded: (result: RoundResult) => void;
  /** Y2: overlay hediye tablosunu güncel ayarlarla hesaplasın diye. */
  config: (config: GameConfig) => void;
  /** D1/D2: admin'in gönderdiği ya da döngüden sıradaki duyuru. */
  announce: (announcement: Announcement) => void;
  /** Müzik ayarı ve duyuru listesi değişince. */
  presentation: (settings: PresentationSettings) => void;
}

/** Overlay ve admin sunucuya Socket.IO üzerinden komut göndermez; admin komutları REST ile gider. */
export interface ClientToServerEvents {}
