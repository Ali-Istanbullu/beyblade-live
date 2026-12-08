import { eq } from "drizzle-orm";
import type { LeaderboardEntry, RoundResult } from "@beyblade/shared";
import type { Db } from "./client.js";
import { configHistory, rounds, roundScores } from "./schema.js";

export class RoundRepository {
  constructor(private readonly db: Db) {}

  async createRound(id: string, startedAt: Date): Promise<void> {
    await this.db.insert(rounds).values({ id, startedAt }).onConflictDoNothing();
  }

  async finishRound(result: RoundResult, endedAt: Date, scores: LeaderboardEntry[]): Promise<void> {
    await this.db.transaction(async (tx) => {
      await tx
        .update(rounds)
        .set({
          endedAt,
          winner: result.winner ?? "draw",
          redSpeed: result.finalSpeeds.red,
          blueSpeed: result.finalSpeeds.blue,
        })
        .where(eq(rounds.id, result.roundId));
      if (scores.length > 0) {
        await tx
          .insert(roundScores)
          .values(scores.map((s, i) => ({ roundId: result.roundId, ...s, rank: i + 1 })))
          .onConflictDoNothing();
      }
    });
  }

  async logConfig(config: unknown): Promise<void> {
    await this.db.insert(configHistory).values({ config });
  }
}
