import { io, type Socket } from "socket.io-client";
import type { ClientToServerEvents, ServerToClientEvents } from "@beyblade/shared";

const SERVER_URL = import.meta.env.VITE_GAME_SERVER_URL ?? "http://127.0.0.1:4000";

export type GameSocket = Socket<ServerToClientEvents, ClientToServerEvents>;

/** Socket.IO bağlantı koparsa kendiliğinden yeniden bağlanır (M9). */
export function connect(): GameSocket {
  return io(SERVER_URL, { transports: ["websocket"] });
}
