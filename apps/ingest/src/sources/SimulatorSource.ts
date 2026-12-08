import { randomUUID } from "node:crypto";
import { Redis } from "ioredis";
import { SIMULATOR_CHANNEL, type GameEvent, type SimulatorCommand } from "@beyblade/shared";
import type { EmitFn, EventSource } from "./EventSource.js";

/** Otomatik modda kullanılan örnek hediyeler; elmas değerleri simülasyon içindir. */
const SAMPLE_GIFTS = [
  { giftId: 1, giftName: "Gül", diamondCount: 1 },
  { giftId: 2, giftName: "Parmak Kalp", diamondCount: 5 },
  { giftId: 3, giftName: "Dondurma", diamondCount: 10 },
  { giftId: 4, giftName: "Yıldız Yağmuru", diamondCount: 100 },
  { giftId: 5, giftName: "Aslan", diamondCount: 1000 },
] as const;

const SAMPLE_USERS = Array.from({ length: 20 }, (_, i) => `test_izleyici_${i + 1}`);

/**
 * M13/M16: admin → game-server → Redis kanalı → burası.
 * Sahte hediye ve yorumları TikTok olaylarıyla aynı biçimde üretir.
 */
export class SimulatorSource implements EventSource {
  readonly name = "simulator";
  private subscriber: Redis | null = null;
  private autoTimer: NodeJS.Timeout | null = null;
  /** Kimin hangi takımı en son yazdığı; takım yazısı yalnızca değişince gönderilir. */
  private readonly lastTeam = new Map<string, "red" | "blue">();

  constructor(private readonly redisUrl: string) {}

  async start(emit: EmitFn): Promise<void> {
    const subscriber = new Redis(this.redisUrl);
    this.subscriber = subscriber;

    subscriber.on("message", (_channel, raw) => {
      let command: SimulatorCommand;
      try {
        command = JSON.parse(raw) as SimulatorCommand;
      } catch {
        console.warn("[simülatör] geçersiz komut:", raw);
        return;
      }
      void this.handle(command, emit);
    });

    await subscriber.subscribe(SIMULATOR_CHANNEL);
    console.log(`[simülatör] "${SIMULATOR_CHANNEL}" kanalı dinleniyor`);
  }

  async stop(): Promise<void> {
    this.setAuto(false, 0, async () => {});
    await this.subscriber?.quit();
    this.subscriber = null;
  }

  private async handle(command: SimulatorCommand, emit: EmitFn): Promise<void> {
    switch (command.type) {
      case "chat":
        await emit(this.chat(command.nickname, command.text));
        break;
      case "gift":
        // Gerçek yayında hediye yorum sayılmaz. İzleyici takımını bir kez yazar; simülatör de
        // takım yazısını yalnızca bu kişi için takım ilk kez seçiliyor ya da değişiyorsa gönderir.
        if (command.team && this.lastTeam.get(command.nickname) !== command.team) {
          this.lastTeam.set(command.nickname, command.team);
          await emit(this.chat(command.nickname, command.team === "red" ? "kırmızı" : "mavi"));
        }
        await emit(this.gift(command.nickname, 0, command.giftName, command.diamondCount, command.count));
        break;
      case "auto":
        this.setAuto(command.enabled, command.eventsPerSecond, emit);
        break;
    }
  }

  private setAuto(enabled: boolean, eventsPerSecond: number, emit: EmitFn): void {
    if (this.autoTimer) clearInterval(this.autoTimer);
    this.autoTimer = null;
    if (!enabled || eventsPerSecond <= 0) return;

    const intervalMs = Math.max(1000 / eventsPerSecond, 10);
    this.autoTimer = setInterval(() => void emit(this.randomEvent()), intervalMs);
    console.log(`[simülatör] otomatik mod: saniyede ${eventsPerSecond} olay`);
  }

  private randomEvent(): GameEvent {
    const nickname = pick(SAMPLE_USERS);
    const roll = Math.random();
    if (roll < 0.3) return this.chat(nickname, Math.random() < 0.5 ? "kırmızı" : "mavi");
    if (roll < 0.6) return this.chat(nickname, "selam");
    const g = pick(SAMPLE_GIFTS);
    return this.gift(nickname, g.giftId, g.giftName, g.diamondCount, 1);
  }

  private chat(nickname: string, text: string): GameEvent {
    return { ...this.base(nickname), type: "chat", text };
  }

  private gift(nickname: string, giftId: number, giftName: string, diamondCount: number, count: number): GameEvent {
    return { ...this.base(nickname), type: "gift", giftId, giftName, diamondCount, count };
  }

  private base(nickname: string) {
    return {
      id: randomUUID(),
      source: "simulator" as const,
      receivedAt: Date.now(),
      userId: `sim:${nickname}`,
      uniqueId: nickname,
      nickname,
    };
  }
}

function pick<T>(items: readonly T[]): T {
  return items[Math.floor(Math.random() * items.length)]!;
}
