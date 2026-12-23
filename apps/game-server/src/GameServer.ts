import { randomUUID } from "node:crypto";
import type { Server as SocketServer } from "socket.io";
import {
  LEADERBOARD_SIZE,
  type ClientToServerEvents,
  type GameConfig,
  type GameEvent,
  type GameState,
  type LeaderboardEntry,
  type RoundResult,
  type ServerToClientEvents,
  type SimulatorCommand,
} from "@beyblade/shared";
import { GameEngine } from "./engine/GameEngine.js";
import type { EventLogBuffer } from "./db/EventLogBuffer.js";
import type { RoundRepository } from "./db/RoundRepository.js";
import type { RedisStore } from "./store/RedisStore.js";

const TICK_MS = 50; // F4: saniyede 20 güncelleme
const PERSIST_MS = 1000; // M20: durum her saniye Redis'e

type Io = SocketServer<ClientToServerEvents, ServerToClientEvents>;

/** Motoru, depolamayı ve Socket.IO'yu birbirine bağlayan katman. */
export class GameServer {
  private tickTimer: NodeJS.Timeout | null = null;
  private persistTimer: NodeJS.Timeout | null = null;
  private busy = false;

  private constructor(
    private readonly engine: GameEngine,
    private currentConfig: GameConfig,
    private readonly store: RedisStore,
    private readonly rounds: RoundRepository,
    private readonly eventLog: EventLogBuffer,
    private readonly io: Io,
  ) {}

  static async create(store: RedisStore, rounds: RoundRepository, eventLog: EventLogBuffer, io: Io): Promise<GameServer> {
    const [config, snapshot] = await Promise.all([store.loadConfig(), store.loadSnapshot()]);
    const engine = new GameEngine(snapshot ?? undefined);
    if (snapshot?.status === "running") console.log(`[oyun] ${snapshot.roundId} turuna kaldığı yerden devam ediliyor`);
    return new GameServer(engine, config, store, rounds, eventLog, io);
  }

  start(): void {
    this.engine.tick(Date.now(), this.currentConfig); // zaman referansını başlat, kapalıyken geçen süre için düşüş uygulanmaz
    this.tickTimer = setInterval(() => void this.onTick(), TICK_MS);
    this.persistTimer = setInterval(() => void this.persist(), PERSIST_MS);
  }

  async stop(): Promise<void> {
    if (this.tickTimer) clearInterval(this.tickTimer);
    if (this.persistTimer) clearInterval(this.persistTimer);
    await this.persist();
  }

  state(): GameState {
    return this.engine.state();
  }

  config(): GameConfig {
    return this.currentConfig;
  }

  async updateConfig(config: GameConfig): Promise<GameConfig> {
    this.currentConfig = config;
    this.io.emit("config", config);
    await this.store.saveConfig(config);
    await this.rounds.logConfig(config);
    return config;
  }

  /** K23: ilk tur admin panelinden başlatılır. */
  async startRound(): Promise<boolean> {
    if (this.engine.isRunning) return false;
    await this.beginRound(Date.now());
    return true;
  }

  async stopRound(): Promise<boolean> {
    const result = this.engine.stopRound();
    if (!result) return false;
    await this.endRound(result);
    return true;
  }

  async leaderboard(): Promise<LeaderboardEntry[]> {
    const roundId = this.engine.currentRoundId;
    return roundId ? this.store.topScores(roundId, LEADERBOARD_SIZE) : [];
  }

  /** false: komutu dinleyen yok (canlı mod); sahte katkı gerçek izleyicilere gösterilmez. */
  async sendSimulatorCommand(command: SimulatorCommand): Promise<boolean> {
    return (await this.store.publishSimulatorCommand(command)) > 0;
  }

  simulatorAvailable(): Promise<boolean> {
    return this.store.simulatorListening();
  }

  /** Stream'den gelen her olay. */
  async handleEvent(event: GameEvent): Promise<void> {
    const roundId = this.engine.currentRoundId;
    const running = this.engine.isRunning;
    this.eventLog.push(event, running ? roundId : null);

    const effect = this.engine.handle(event, Date.now(), this.currentConfig);
    if (!effect || !roundId) return;

    await this.store.addScore(roundId, effect.score);
    this.io.emit("highlight", effect.highlight);
  }

  private async onTick(): Promise<void> {
    const result = this.engine.tick(Date.now(), this.currentConfig);
    this.io.emit("state", this.engine.state());

    if (this.busy) return;
    if (result.ended || result.startNextRound) {
      this.busy = true;
      try {
        if (result.ended) await this.endRound(result.ended);
        if (result.startNextRound) await this.beginRound(Date.now());
      } catch (err) {
        console.error("[oyun] tur geçişi hatası:", (err as Error).message);
      } finally {
        this.busy = false;
      }
    }
  }

  private async beginRound(now: number): Promise<void> {
    const roundId = randomUUID();
    await this.rounds.createRound(roundId, new Date(now));
    this.engine.startRound(roundId, now, this.currentConfig);
    await this.persist();
    console.log(`[oyun] tur başladı: ${roundId}`);
  }

  private async endRound(result: RoundResult): Promise<void> {
    this.io.emit("roundEnded", result);
    const scores = await this.store.topScores(result.roundId);
    await this.rounds.finishRound(result, new Date(), scores);
    await this.persist();
    console.log(`[oyun] tur bitti: ${result.roundId}, kazanan: ${result.winner ?? "berabere"}`);
  }

  private async persist(): Promise<void> {
    try {
      await this.store.saveSnapshot(this.engine.snapshot());
      this.io.emit("leaderboard", await this.leaderboard());
    } catch (err) {
      console.error("[oyun] durum kaydedilemedi:", (err as Error).message);
    }
  }
}
