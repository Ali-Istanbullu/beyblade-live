import { Text } from "pixi.js";
import type { PresentationSettings } from "@beyblade/shared";
import { FONT, WIDTH } from "./theme.js";

/**
 * D4: müzik overlay'de çalar; TikTok'un Mobil oyun modu cihaz sesini yayına alır.
 * Tarayıcı kullanıcı dokunmadan ses başlatmaz; ilk dokunuşta unlock() çağrılır.
 */
export class Music {
  private readonly audio = new Audio();
  private tracks: string[] = [];
  private order: string[] = [];
  private settings: PresentationSettings["music"] = { enabled: false, volume: 40 };
  private unlocked = false;
  /** Yalnızca yayıncı görsün diye en üstte (TikTok'un profil satırının altında kalır). */
  readonly hint = new Text({
    text: "🔊 Müzik için ekrana bir kez dokun",
    style: { fontFamily: FONT, fontSize: 30, fontWeight: "700", fill: 0xffe066 },
  });

  constructor() {
    this.hint.anchor.set(0.5, 0);
    this.hint.position.set(WIDTH / 2, 56);
    this.hint.visible = false;
    this.audio.addEventListener("ended", () => this.playNext());
    this.audio.addEventListener("error", () => {
      console.warn("[müzik] çalınamadı:", this.audio.src);
      this.playNext();
    });
    void this.loadTracks();
  }

  apply(music: PresentationSettings["music"]): void {
    this.settings = music;
    this.audio.volume = music.volume / 100;
    if (!music.enabled) this.audio.pause();
    else if (this.unlocked && this.audio.paused) this.resume();
    this.refreshHint();
  }

  unlock(): void {
    if (this.unlocked) return;
    this.unlocked = true;
    if (this.settings.enabled) this.resume();
    this.refreshHint();
  }

  private async loadTracks(): Promise<void> {
    try {
      const res = await fetch("/music/index.json");
      this.tracks = (await res.json()) as string[];
    } catch {
      this.tracks = [];
    }
    if (this.tracks.length === 0) console.info("[müzik] apps/overlay/public/music boş");
    this.refreshHint();
    if (this.unlocked && this.settings.enabled) this.resume();
  }

  private resume(): void {
    if (this.audio.src && !this.audio.ended) {
      void this.audio.play().catch(() => {});
      return;
    }
    this.playNext();
  }

  private playNext(): void {
    if (this.tracks.length === 0 || !this.settings.enabled || !this.unlocked) return;
    if (this.order.length === 0) this.order = shuffle([...this.tracks]);
    const next = this.order.shift()!;
    this.audio.src = `/music/${encodeURIComponent(next)}`;
    void this.audio.play().catch((err: Error) => console.warn("[müzik]", err.message));
  }

  private refreshHint(): void {
    this.hint.visible = this.settings.enabled && !this.unlocked && this.tracks.length > 0;
  }
}

function shuffle<T>(items: T[]): T[] {
  for (let i = items.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [items[i], items[j]] = [items[j]!, items[i]!];
  }
  return items;
}
