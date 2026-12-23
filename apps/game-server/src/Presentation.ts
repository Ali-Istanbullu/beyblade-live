import { randomUUID } from "node:crypto";
import type { Server as SocketServer } from "socket.io";
import type {
  Announcement,
  AnnouncementMessage,
  ClientToServerEvents,
  PresentationSettings,
  ServerToClientEvents,
} from "@beyblade/shared";
import type { RedisStore } from "./store/RedisStore.js";

type Io = SocketServer<ClientToServerEvents, ServerToClientEvents>;

/** Duyuruları (D1) ve sırayla dönen listeyi (D2) yönetir; müzik ayarını overlay'e iletir (D4). */
export class Presentation {
  private timer: NodeJS.Timeout | null = null;
  private next = 0;

  private constructor(
    private current: PresentationSettings,
    private readonly store: RedisStore,
    private readonly io: Io,
  ) {}

  static async create(store: RedisStore, io: Io): Promise<Presentation> {
    return new Presentation(await store.loadPresentation(), store, io);
  }

  settings(): PresentationSettings {
    return this.current;
  }

  start(): void {
    this.schedule();
  }

  stop(): void {
    if (this.timer) clearInterval(this.timer);
    this.timer = null;
  }

  async update(settings: PresentationSettings): Promise<PresentationSettings> {
    this.current = settings;
    this.next = 0;
    await this.store.savePresentation(settings);
    this.io.emit("presentation", settings);
    this.schedule();
    return settings;
  }

  /** Admin'in "şimdi gönder" dediği mesaj; döngüyü bozmaz. */
  announce(message: AnnouncementMessage): Announcement {
    const announcement = { id: randomUUID(), text: message.text.trim(), style: message.style };
    this.io.emit("announce", announcement);
    return announcement;
  }

  private schedule(): void {
    this.stop();
    const { rotateEnabled, rotateSec, messages } = this.current;
    if (!rotateEnabled || messages.length === 0) return;
    this.timer = setInterval(() => {
      const list = this.current.messages;
      if (list.length === 0) return;
      const message = list[this.next % list.length]!;
      this.next = (this.next + 1) % list.length;
      this.announce(message);
    }, rotateSec * 1000);
  }
}
