/**
 * Yayın sunumu: duyurular (D1, D2) ve müzik (D4). Oyun kurallarından (GameConfig) ayrı tutulur;
 * değişmesi skoru etkilemez ve config_history'ye yazılmaz.
 */
export type AnnouncementStyle = "ticker" | "banner";

export interface AnnouncementMessage {
  text: string;
  /** D1: ticker = üst ortada kayan şerit, banner = arenanın ortasında birkaç saniyelik afiş. */
  style: AnnouncementStyle;
}

export interface Announcement extends AnnouncementMessage {
  id: string;
}

export interface PresentationSettings {
  /** D2: liste sırayla ve kendiliğinden gösterilir. */
  messages: AnnouncementMessage[];
  rotateEnabled: boolean;
  rotateSec: number;
  /** D4: müziği overlay çalar; dosyalar apps/overlay/public/music içinde. */
  music: { enabled: boolean; volume: number };
}

export const ANNOUNCEMENT_MAX_LEN = 120;
export const ANNOUNCEMENT_MAX_COUNT = 20;
export const ROTATE_MIN_SEC = 10;
/** Afişin ekranda kalma süresi. */
export const BANNER_MS = 5000;

export const DEFAULT_PRESENTATION: PresentationSettings = {
  messages: [
    { text: "Takımını seç: sohbete KIRMIZI ya da MAVİ yaz!", style: "ticker" },
    { text: "Hediyeler takımının topacını hızlandırır", style: "banner" },
    { text: "Yorum yazmak da takımına +1 hız verir", style: "ticker" },
  ],
  rotateEnabled: true,
  rotateSec: 30,
  music: { enabled: false, volume: 40 },
};
