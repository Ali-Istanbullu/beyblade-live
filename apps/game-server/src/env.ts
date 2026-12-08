function required(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`Ortam değişkeni eksik: ${name}`);
  return value;
}

export const env = {
  redisUrl: required("REDIS_URL"),
  databaseUrl: required("DATABASE_URL"),
  port: Number(process.env.GAME_SERVER_PORT ?? 4000),
  /** M14: yalnızca bu bilgisayardan erişilir. */
  host: "127.0.0.1",
};
