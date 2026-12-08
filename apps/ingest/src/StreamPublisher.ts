import { Redis } from "ioredis";
import { STREAM_EVENTS, type GameEvent } from "@beyblade/shared";

/** Olayları Redis Stream'e yazar (M8). Game-server consumer group ile okur. */
export class StreamPublisher {
  private readonly redis: Redis;

  constructor(redisUrl: string, private readonly maxLen: number) {
    this.redis = new Redis(redisUrl);
  }

  async publish(event: GameEvent): Promise<void> {
    await this.redis.xadd(STREAM_EVENTS, "MAXLEN", "~", this.maxLen, "*", "event", JSON.stringify(event));
  }

  async close(): Promise<void> {
    await this.redis.quit();
  }
}
