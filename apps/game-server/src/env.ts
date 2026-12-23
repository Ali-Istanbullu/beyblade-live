function required(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`Ortam değişkeni eksik: ${name}`);
  return value;
}

export const env = {
  redisUrl: required("REDIS_URL"),
  databaseUrl: required("DATABASE_URL"),
  port: Number(process.env.GAME_SERVER_PORT ?? 4000),
  /**
   * M24a: telefon overlay'i görebilsin diye ev ağına açık dinler.
   * REST (/api) yine yalnızca bu bilgisayardan kabul edilir; ağdan sadece Socket.IO (okuma) gelir.
   */
  host: process.env.GAME_SERVER_HOST ?? "0.0.0.0",
};
