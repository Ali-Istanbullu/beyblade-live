import { randomUUID } from "node:crypto";
import { TikTokLiveConnection, WebcastEvent, ControlEvent, type ClientEventMap } from "tiktok-live-connector";
import type { EmitFn, EventSource } from "./EventSource.js";
import { GiftStreakTracker } from "./GiftStreakTracker.js";

const RECONNECT_DELAY_MS = 10_000;

/**
 * Paketin tipleri "typed-emitter"ı NodeNext modül çözümünde göremediği için `on` tipsiz kalıyor.
 * Çalışma zamanında bağlantı bir EventEmitter; burada paketin kendi ClientEventMap'iyle tipliyoruz.
 */
type TypedConnection = {
  on<E extends keyof ClientEventMap>(event: E, handler: ClientEventMap[E]): unknown;
};

/**
 * tiktok-live-connector 2.5.x ile yayına bağlanır, olayları standart biçime çevirir.
 * Alan adları paketin tiktok-live-proto/v3 tiplerinden alındı (User.displayId = @kullanıcıadı,
 * Gift.type === 1 → seri yapılabilen hediye, repeatEnd sayı olarak gelir).
 * Oyun chat'e hiçbir şey yazmaz (G13): yalnızca dinler.
 */
export class TikTokSource implements EventSource {
  readonly name = "tiktok";
  private connection: TikTokLiveConnection | null = null;
  private readonly streaks = new GiftStreakTracker();
  private stopped = false;
  private reconnectTimer: NodeJS.Timeout | null = null;

  constructor(private readonly username: string) {
    if (!username) throw new Error("TIKTOK_USERNAME boş olamaz");
  }

  async start(emit: EmitFn): Promise<void> {
    this.stopped = false;
    await this.connect(emit);
  }

  async stop(): Promise<void> {
    this.stopped = true;
    if (this.reconnectTimer) clearTimeout(this.reconnectTimer);
    this.connection?.disconnect();
    this.connection = null;
  }

  private async connect(emit: EmitFn): Promise<void> {
    const connection = new TikTokLiveConnection(this.username, {});
    this.connection = connection;
    const events = connection as unknown as TypedConnection;

    events.on(WebcastEvent.CHAT, (msg) => {
      const user = msg.user;
      if (!user) return;
      void emit({
        type: "chat",
        id: msg.common?.msgId || randomUUID(),
        source: "tiktok",
        receivedAt: Date.now(),
        userId: user.id,
        uniqueId: user.displayId,
        nickname: user.nickname || user.displayId,
        text: msg.content,
      });
    });

    events.on(WebcastEvent.GIFT, (msg) => {
      const user = msg.user;
      const gift = msg.gift;
      if (!user || !gift) return;

      const streakKey = `${user.id}:${msg.giftId}:${msg.groupId}`;
      const added = this.streaks.delta(streakKey, msg.repeatCount, gift.type === 1, Boolean(msg.repeatEnd));
      if (added === 0) return;

      void emit({
        type: "gift",
        id: msg.common?.msgId || randomUUID(),
        source: "tiktok",
        receivedAt: Date.now(),
        userId: user.id,
        uniqueId: user.displayId,
        nickname: user.nickname || user.displayId,
        giftId: Number(msg.giftId),
        giftName: gift.name,
        diamondCount: gift.diamondCount,
        count: added,
      });
    });

    events.on(ControlEvent.DISCONNECTED, ({ code, reason }) => {
      console.warn(`[tiktok] bağlantı koptu (${code}) ${reason ?? ""}`);
      this.scheduleReconnect(emit);
    });

    events.on(ControlEvent.ERROR, (err) => {
      console.error("[tiktok] hata:", err?.message ?? err);
    });

    try {
      const state = await connection.connect();
      console.log(`[tiktok] @${this.username} yayınına bağlanıldı, oda: ${state.roomId}`);
    } catch (err) {
      console.error(`[tiktok] bağlanılamadı: ${(err as Error).message}`);
      this.scheduleReconnect(emit);
    }
  }

  private scheduleReconnect(emit: EmitFn): void {
    if (this.stopped || this.reconnectTimer) return;
    console.log(`[tiktok] ${RECONNECT_DELAY_MS / 1000} sn sonra yeniden denenecek`);
    this.reconnectTimer = setTimeout(() => {
      this.reconnectTimer = null;
      void this.connect(emit);
    }, RECONNECT_DELAY_MS);
  }
}
