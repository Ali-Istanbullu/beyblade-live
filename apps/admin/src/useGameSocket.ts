import { useEffect, useState } from "react";
import { io, type Socket } from "socket.io-client";
import type { ClientToServerEvents, GameConfig, GameState, LeaderboardEntry, ServerToClientEvents } from "@beyblade/shared";
import { SERVER_URL } from "./api.js";

/** Canlı durum ve lider tablosu Socket.IO'dan gelir (M9); admin komutları REST ile gider. */
export function useGameSocket() {
  const [connected, setConnected] = useState(false);
  const [state, setState] = useState<GameState | null>(null);
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);
  const [config, setConfig] = useState<GameConfig | null>(null);

  useEffect(() => {
    const socket: Socket<ServerToClientEvents, ClientToServerEvents> = io(SERVER_URL, { transports: ["websocket"] });
    socket.on("connect", () => setConnected(true));
    socket.on("disconnect", () => setConnected(false));
    socket.on("state", setState);
    socket.on("leaderboard", setLeaderboard);
    socket.on("config", setConfig);
    return () => {
      socket.close();
    };
  }, []);

  return { connected, state, leaderboard, config };
}
