import { env } from "./env.js";
import { StreamPublisher } from "./StreamPublisher.js";
import type { EventSource } from "./sources/EventSource.js";
import { SimulatorSource } from "./sources/SimulatorSource.js";
import { TikTokSource } from "./sources/TikTokSource.js";

const publisher = new StreamPublisher(env.redisUrl, env.streamMaxLen);

const source: EventSource =
  env.source === "tiktok" ? new TikTokSource(env.tiktokUsername) : new SimulatorSource(env.redisUrl);

await source.start(async (event) => {
  try {
    await publisher.publish(event);
  } catch (err) {
    console.error("[ingest] Stream'e yazılamadı:", (err as Error).message);
  }
});
console.log(`[ingest] kaynak: ${source.name}`);

let shuttingDown = false;

async function shutdown(signal: string): Promise<void> {
  if (shuttingDown) return; // Ctrl+C bazen hem SIGINT hem SIGTERM gönderir
  shuttingDown = true;
  console.log(`[ingest] ${signal} alındı, kapanıyor`);
  await source.stop();
  await publisher.close();
  process.exit(0);
}

process.on("SIGINT", () => void shutdown("SIGINT"));
process.on("SIGTERM", () => void shutdown("SIGTERM"));
