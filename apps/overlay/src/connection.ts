import { io, type Socket } from "socket.io-client";
import type { ClientToServerEvents, ServerToClientEvents } from "@beyblade/shared";

// Overlay hangi adresten açıldıysa game-server'a da oradan bağlanır: bilgisayarda 127.0.0.1, telefonda bilgisayarın IP'si.
const SERVER_URL = import.meta.env.VITE_GAME_SERVER_URL ?? `http://${location.hostname}:4000`;

export type GameSocket = Socket<ServerToClientEvents, ClientToServerEvents>;

/** Socket.IO bağlantı koparsa kendiliğinden yeniden bağlanır (M9). */
export function connect(): GameSocket {
  return io(SERVER_URL, { transports: ["websocket"] });
}
