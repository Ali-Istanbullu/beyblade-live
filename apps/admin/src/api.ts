import type { Announcement, AnnouncementMessage, GameConfig, GameState, PresentationSettings, SimulatorCommand } from "@beyblade/shared";

export const SERVER_URL = import.meta.env.VITE_GAME_SERVER_URL ?? "http://127.0.0.1:4000";
export const OVERLAY_URL = import.meta.env.VITE_OVERLAY_URL ?? "http://127.0.0.1:5174";

async function request<T>(method: string, path: string, body?: unknown): Promise<T> {
  const res = await fetch(`${SERVER_URL}/api${path}`, {
    method,
    headers: body === undefined ? undefined : { "Content-Type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const data = (await res.json().catch(() => ({}))) as T & { error?: string };
  if (!res.ok) throw new Error(data.error ?? `İstek başarısız (${res.status})`);
  return data;
}

export const api = {
  getConfig: () => request<GameConfig>("GET", "/config"),
  saveConfig: (config: GameConfig) => request<GameConfig>("PUT", "/config", config),
  startRound: () => request<GameState>("POST", "/round/start"),
  stopRound: () => request<GameState>("POST", "/round/stop"),
  simulate: (command: SimulatorCommand) => request<{ ok: true }>("POST", "/simulator", command),
  getPresentation: () => request<PresentationSettings>("GET", "/presentation"),
  savePresentation: (settings: PresentationSettings) => request<PresentationSettings>("PUT", "/presentation", settings),
  announce: (message: AnnouncementMessage) => request<Announcement>("POST", "/announce", message),
  simulatorStatus: () => request<{ available: boolean }>("GET", "/simulator"),
};
