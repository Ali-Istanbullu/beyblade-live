import { hostname } from "node:os";
import { Redis } from "ioredis";
import { STREAM_EVENTS, STREAM_GROUP_GAME, type GameEvent } from "@beyblade/shared";

type StreamReply = [stream: string, entries: [id: string, fields: string[]][]][] | null;

/**
 * M8: Redis Stream'i consumer group ile okur. Önce bu tüketiciye teslim edilip onaylanmamış
 * (çökme öncesi kalan) olayları, sonra yenileri işler; her olay işlendikten sonra XACK atılır.
 */
export class StreamConsumer {
  private running = false;
  private readonly consumer = `game-server@${hostname()}`;

  /** XREADGROUP BLOCK bağlantıyı meşgul ettiği için ayrı bir bağlantı kullanılır. */
  constructor(private readonly redis: Redis) {}

  async start(handler: (event: GameEvent) => Promise<void>): Promise<void> {
    await this.ensureGroup();
    this.running = true;
    void this.loop(handler);
  }

  stop(): void {
    this.running = false;
  }

  private async ensureGroup(): Promise<void> {
    try {
      await this.redis.xgroup("CREATE", STREAM_EVENTS, STREAM_GROUP_GAME, "$", "MKSTREAM");
    } catch (err) {
      if (!(err as Error).message.includes("BUSYGROUP")) throw err;
    }
  }

  private async loop(handler: (event: GameEvent) => Promise<void>): Promise<void> {
    let cursor = "0"; // önce bekleyenler
    while (this.running) {
      try {
        const reply = (await this.redis.xreadgroup(
          "GROUP", STREAM_GROUP_GAME, this.consumer,
          "COUNT", 100, "BLOCK", 1000,
          "STREAMS", STREAM_EVENTS, cursor,
        )) as StreamReply;

        const entries = reply?.[0]?.[1] ?? [];
        if (cursor === "0" && entries.length === 0) {
          cursor = ">"; // bekleyen kalmadı, yenilere geç
          continue;
        }

        for (const [id, fields] of entries) {
          const json = fields[fields.indexOf("event") + 1];
          if (json) {
            try {
              await handler(JSON.parse(json) as GameEvent);
            } catch (err) {
              console.error(`[stream] ${id} işlenemedi:`, (err as Error).message);
            }
          }
          await this.redis.xack(STREAM_EVENTS, STREAM_GROUP_GAME, id);
        }
      } catch (err) {
        console.error("[stream] okuma hatası:", (err as Error).message);
        await new Promise((r) => setTimeout(r, 1000));
      }
    }
  }
}
