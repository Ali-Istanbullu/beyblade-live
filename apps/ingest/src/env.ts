import type { EventSourceName } from "@beyblade/shared";

function required(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`Ortam değişkeni eksik: ${name}`);
  return value;
}

/** `npm run live` ingest'i --tiktok ile başlatır; .env'deki EVENT_SOURCE'u ezer. */
const source = (process.argv.includes("--tiktok") ? "tiktok" : (process.env.EVENT_SOURCE ?? "simulator")) as EventSourceName;
if (source !== "tiktok" && source !== "simulator") {
  throw new Error(`EVENT_SOURCE "tiktok" ya da "simulator" olmalı, gelen: ${source}`);
}

if (source === "tiktok" && !process.env.TIKTOK_USERNAME) {
  throw new Error("TikTok modunda .env'de TIKTOK_USERNAME dolu olmalı (yayın açan hesabın kullanıcı adı, @ olmadan)");
}

export const env = {
  redisUrl: required("REDIS_URL"),
  source,
  /** Yalnızca EVENT_SOURCE=tiktok iken gerekli. */
  tiktokUsername: process.env.TIKTOK_USERNAME ?? "",
  /** Stream'in tutacağı yaklaşık en fazla olay sayısı; kalıcı kayıt PostgreSQL'de (M5). */
  streamMaxLen: Number(process.env.STREAM_MAXLEN ?? 100_000),
};
