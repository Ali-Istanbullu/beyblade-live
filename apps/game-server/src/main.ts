import { createServer } from "node:http";
import express, { type NextFunction, type Request, type Response } from "express";
import { Redis } from "ioredis";
import { Server as SocketServer } from "socket.io";
import type { ClientToServerEvents, ServerToClientEvents } from "@beyblade/shared";
import { createRoutes } from "./api/routes.js";
import { createDb, runMigrations } from "./db/client.js";
import { EventLogBuffer } from "./db/EventLogBuffer.js";
import { RoundRepository } from "./db/RoundRepository.js";
import { env } from "./env.js";
import { GameServer } from "./GameServer.js";
import { RedisStore } from "./store/RedisStore.js";
import { StreamConsumer } from "./store/StreamConsumer.js";

/** Admin (Vite) ve overlay yerel geliştirme sunucularından gelen isteklere izin verilir. */
const LOCAL_ORIGIN = /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/;

const { db, pool } = createDb(env.databaseUrl);
await runMigrations(db);

const redis = new Redis(env.redisUrl);
const streamRedis = new Redis(env.redisUrl);
const store = new RedisStore(redis);
const rounds = new RoundRepository(db);
const eventLog = new EventLogBuffer(db);

const app = express();
app.use((req, res, next) => {
  const origin = req.headers.origin;
  if (origin && LOCAL_ORIGIN.test(origin)) {
    res.setHeader("Access-Control-Allow-Origin", origin);
    res.setHeader("Access-Control-Allow-Methods", "GET,PUT,POST,OPTIONS");
    res.setHeader("Access-Control-Allow-Headers", "Content-Type");
  }
  if (req.method === "OPTIONS") {
    res.sendStatus(204);
    return;
  }
  next();
});
app.use(express.json({ limit: "16kb" }));

const httpServer = createServer(app);
const io = new SocketServer<ClientToServerEvents, ServerToClientEvents>(httpServer, {
  cors: { origin: LOCAL_ORIGIN },
});

const game = await GameServer.create(store, rounds, eventLog, io);
app.use("/api", createRoutes(game));
app.use((err: Error, _req: Request, res: Response, _next: NextFunction) => {
  console.error("[api] hata:", err.message);
  res.status(500).json({ error: "Sunucu hatası" });
});

io.on("connection", (socket) => {
  socket.emit("state", game.state());
  socket.emit("config", game.config());
  void game.leaderboard().then((entries) => socket.emit("leaderboard", entries));
});

const consumer = new StreamConsumer(streamRedis);
await consumer.start((event) => game.handleEvent(event));
game.start();

httpServer.listen(env.port, env.host, () => {
  console.log(`[game-server] http://${env.host}:${env.port} dinleniyor`);
});

let shuttingDown = false;

async function shutdown(signal: string): Promise<void> {
  if (shuttingDown) return; // Ctrl+C bazen hem SIGINT hem SIGTERM gönderir
  shuttingDown = true;
  console.log(`[game-server] ${signal} alındı, kapanıyor`);
  consumer.stop();
  await game.stop();
  await eventLog.close();
  io.close();
  await Promise.all([redis.quit(), streamRedis.quit(), pool.end()]);
  process.exit(0);
}

process.on("SIGINT", () => void shutdown("SIGINT"));
process.on("SIGTERM", () => void shutdown("SIGTERM"));
