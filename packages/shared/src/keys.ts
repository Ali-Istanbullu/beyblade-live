/** Redis anahtarları ve Stream adları tek yerde (M8). */
export const STREAM_EVENTS = "events";
export const STREAM_GROUP_GAME = "game-server";
export const CONFIG_KEY = "config";

export const roundScoreKey = (roundId: string): string => `round:${roundId}:score`;

/** Simülatör komutlarının game-server'dan ingest'e taşındığı Redis Pub/Sub kanalı (M16). */
export const SIMULATOR_CHANNEL = "simulator:commands";

/** Kişi başı nickname ve takım bilgisi (lider tablosunda göstermek için). */
export const roundUsersKey = (roundId: string): string => `round:${roundId}:users`;

/** M20: game-server'ın her saniye yazdığı tur durumu; çökmeden sonra buradan devam eder. */
export const ROUND_SNAPSHOT_KEY = "round:current";

/** Duyuru listesi ve müzik ayarı (PresentationSettings). */
export const PRESENTATION_KEY = "presentation";
