/** Redis anahtarları ve Stream adları tek yerde (M8). */
export const STREAM_EVENTS = "events";
export const STREAM_GROUP_GAME = "game-server";
export const CONFIG_KEY = "config";

export const roundScoreKey = (roundId: string): string => `round:${roundId}:score`;
