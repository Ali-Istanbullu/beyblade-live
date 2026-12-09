import type { GameConfig, SimulatorCommand } from "@beyblade/shared";

const NUMERIC_FIELDS = [
  "baseGain",
  "perGiftCap",
  "decayPerSecond",
  "commentSpeedGain",
  "commentCooldownMs",
  "roundDurationSec",
] as const satisfies readonly (keyof GameConfig)[];

const isNonNegative = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v) && v >= 0;

/** Geçerliyse null, değilse hata mesajı döner. */
export function validateConfig(input: unknown): string | null {
  if (typeof input !== "object" || input === null) return "Gövde bir nesne olmalı";
  const c = input as Record<string, unknown>;
  for (const field of NUMERIC_FIELDS) {
    if (!isNonNegative(c[field])) return `${field} sıfır ya da pozitif bir sayı olmalı`;
  }
  if ((c.roundDurationSec as number) < 10) return "roundDurationSec en az 10 olmalı";
  if (typeof c.autoStartNextRound !== "boolean") return "autoStartNextRound true/false olmalı";
  const o = c.giftOverrides;
  if (typeof o !== "object" || o === null || Array.isArray(o)) return "giftOverrides bir nesne olmalı";
  for (const [name, v] of Object.entries(o)) if (!isNonNegative(v)) return `giftOverrides.${name} geçersiz`;
  return null;
}

export function validateSimulatorCommand(input: unknown): string | null {
  if (typeof input !== "object" || input === null) return "Gövde bir nesne olmalı";
  const c = input as Partial<SimulatorCommand> & Record<string, unknown>;
  switch (c.type) {
    case "chat":
      return typeof c.nickname === "string" && typeof c.text === "string" ? null : "nickname ve text gerekli";
    case "gift":
      if (typeof c.nickname !== "string" || typeof c.giftName !== "string") return "nickname ve giftName gerekli";
      if (!isNonNegative(c.diamondCount) || !isNonNegative(c.count) || c.count < 1) return "diamondCount ve count geçersiz";
      if (c.team !== undefined && c.team !== "red" && c.team !== "blue") return "team red ya da blue olmalı";
      return null;
    case "auto":
      return typeof c.enabled === "boolean" && isNonNegative(c.eventsPerSecond) ? null : "enabled ve eventsPerSecond gerekli";
    default:
      return "type chat, gift ya da auto olmalı";
  }
}
