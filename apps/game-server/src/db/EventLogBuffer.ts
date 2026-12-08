import type { GameEvent } from "@beyblade/shared";
import type { Db } from "./client.js";
import { events } from "./schema.js";

const FLUSH_INTERVAL_MS = 500;
const FLUSH_SIZE = 100;

type Row = typeof events.$inferInsert;

/** M23: olayları 500 ms'de bir ya da 100 olayda bir (hangisi önce dolarsa) toplu yazar. */
export class EventLogBuffer {
  private rows: Row[] = [];
  private readonly timer: NodeJS.Timeout;
  private flushing: Promise<void> = Promise.resolve();

  constructor(private readonly db: Db) {
    this.timer = setInterval(() => void this.flush(), FLUSH_INTERVAL_MS);
  }

  push(event: GameEvent, roundId: string | null): void {
    const { id, type, source, userId, nickname, receivedAt, ...rest } = event;
    this.rows.push({
      id,
      roundId,
      type,
      source,
      userId,
      nickname,
      payload: rest,
      receivedAt: new Date(receivedAt),
    });
    if (this.rows.length >= FLUSH_SIZE) void this.flush();
  }

  flush(): Promise<void> {
    this.flushing = this.flushing.then(async () => {
      if (this.rows.length === 0) return;
      const batch = this.rows;
      this.rows = [];
      try {
        await this.db.insert(events).values(batch).onConflictDoNothing();
      } catch (err) {
        console.error(`[db] ${batch.length} olay yazılamadı:`, (err as Error).message);
        this.rows.unshift(...batch);
      }
    });
    return this.flushing;
  }

  async close(): Promise<void> {
    clearInterval(this.timer);
    await this.flush();
  }
}
