import type { GameState, Highlight, LeaderboardEntry, RoundResult } from "./game.js";

/** Socket.IO (M9): game-server → overlay / admin */
export interface ServerToClientEvents {
  state: (state: GameState) => void;
  highlight: (highlight: Highlight) => void;
  leaderboard: (entries: LeaderboardEntry[]) => void;
  roundEnded: (result: RoundResult) => void;
}

/** Overlay ve admin sunucuya Socket.IO üzerinden komut göndermez; admin komutları REST ile gider. */
export interface ClientToServerEvents {}
