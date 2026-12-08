import { doublePrecision, integer, jsonb, pgTable, primaryKey, serial, text, timestamp, uuid } from "drizzle-orm/pg-core";

export const rounds = pgTable("rounds", {
  id: uuid("id").primaryKey(),
  startedAt: timestamp("started_at", { withTimezone: true }).notNull(),
  endedAt: timestamp("ended_at", { withTimezone: true }),
  /** "red" | "blue" | "draw"; tur sürerken null. */
  winner: text("winner"),
  redSpeed: doublePrecision("red_speed"),
  blueSpeed: doublePrecision("blue_speed"),
});

/** M5: gelen her olayın kalıcı kaydı. id, Stream'de tekrar gelse bile ikinci kez yazılmasın diye birincil anahtar. */
export const events = pgTable("events", {
  id: text("id").primaryKey(),
  roundId: uuid("round_id").references(() => rounds.id),
  type: text("type").notNull(),
  source: text("source").notNull(),
  userId: text("user_id").notNull(),
  nickname: text("nickname").notNull(),
  payload: jsonb("payload").notNull(),
  receivedAt: timestamp("received_at", { withTimezone: true }).notNull(),
});

export const roundScores = pgTable(
  "round_scores",
  {
    roundId: uuid("round_id")
      .notNull()
      .references(() => rounds.id),
    userId: text("user_id").notNull(),
    nickname: text("nickname").notNull(),
    team: text("team").notNull(),
    points: doublePrecision("points").notNull(),
    rank: integer("rank").notNull(),
  },
  (t) => [primaryKey({ columns: [t.roundId, t.userId, t.team] })], // K24
);

export const configHistory = pgTable("config_history", {
  id: serial("id").primaryKey(),
  config: jsonb("config").notNull(),
  changedAt: timestamp("changed_at", { withTimezone: true }).notNull().defaultNow(),
});
