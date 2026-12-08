import type { Team } from "./game.js";

/**
 * Admin'deki simülatör sekmesinden gelen komutlar (M13).
 * Akış (M16): admin → game-server REST → Redis kanalı → ingest'teki SimulatorSource.
 */
export type SimulatorCommand =
  | {
      type: "gift";
      nickname: string;
      /** Verilirse simülatör önce bu takımı sohbete yazıyormuş gibi seçtirir. */
      team?: Team;
      giftName: string;
      diamondCount: number;
      count: number;
    }
  | {
      type: "chat";
      nickname: string;
      text: string;
    }
  | {
      /** Otomatik mod: saniyede `eventsPerSecond` rastgele hediye/yorum üretir. */
      type: "auto";
      enabled: boolean;
      eventsPerSecond: number;
    };
