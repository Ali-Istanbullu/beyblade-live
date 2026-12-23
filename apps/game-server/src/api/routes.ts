import { Router, type Request, type Response, type NextFunction } from "express";
import type { AnnouncementMessage, GameConfig, PresentationSettings, SimulatorCommand } from "@beyblade/shared";
import type { GameServer } from "../GameServer.js";
import type { Presentation } from "../Presentation.js";
import { validateAnnouncement, validateConfig, validatePresentation, validateSimulatorCommand } from "./validation.js";

type AsyncHandler = (req: Request, res: Response) => Promise<void>;
const wrap = (fn: AsyncHandler) => (req: Request, res: Response, next: NextFunction) => fn(req, res).catch(next);

export function createRoutes(server: GameServer, presentation: Presentation): Router {
  const r = Router();

  r.get("/state", (_req, res) => {
    res.json(server.state());
  });

  r.get("/config", (_req, res) => {
    res.json(server.config());
  });

  r.put("/config", wrap(async (req, res) => {
    const error = validateConfig(req.body);
    if (error) {
      res.status(400).json({ error });
      return;
    }
    res.json(await server.updateConfig(req.body as GameConfig));
  }));

  r.post("/round/start", wrap(async (_req, res) => {
    const started = await server.startRound();
    if (!started) {
      res.status(409).json({ error: "Zaten süren bir tur var" });
      return;
    }
    res.json(server.state());
  }));

  r.post("/round/stop", wrap(async (_req, res) => {
    const stopped = await server.stopRound();
    if (!stopped) {
      res.status(409).json({ error: "Süren bir tur yok" });
      return;
    }
    res.json(server.state());
  }));

  r.get("/leaderboard", wrap(async (_req, res) => {
    res.json(await server.leaderboard());
  }));

  r.get("/simulator", wrap(async (_req, res) => {
    res.json({ available: await server.simulatorAvailable() });
  }));

  r.post("/simulator", wrap(async (req, res) => {
    const error = validateSimulatorCommand(req.body);
    if (error) {
      res.status(400).json({ error });
      return;
    }
    if (!(await server.sendSimulatorCommand(req.body as SimulatorCommand))) {
      res.status(409).json({ error: "Simülatör kapalı: canlı modda (npm run live) sahte katkı gönderilemez" });
      return;
    }
    res.status(202).json({ ok: true });
  }));

  r.get("/presentation", (_req, res) => {
    res.json(presentation.settings());
  });

  r.put("/presentation", wrap(async (req, res) => {
    const error = validatePresentation(req.body);
    if (error) {
      res.status(400).json({ error });
      return;
    }
    const { messages, rotateEnabled, rotateSec, music } = req.body as PresentationSettings;
    res.json(await presentation.update({
      messages: messages.map((m) => ({ text: m.text.trim(), style: m.style })),
      rotateEnabled,
      rotateSec,
      music: { enabled: music.enabled, volume: music.volume },
    }));
  }));

  r.post("/announce", (req, res) => {
    const error = validateAnnouncement(req.body);
    if (error) {
      res.status(400).json({ error });
      return;
    }
    res.json(presentation.announce(req.body as AnnouncementMessage));
  });

  return r;
}
