import type { Team } from "@beyblade/shared";

/**
 * V1: 10 seviye, her eşik bir öncekinin iki katı: 100, 200, 400 … 51.200.
 * Hız ne kadar büyürse büyüsün ekranda yeni bir şey olur (G16).
 */
export const LEVEL_THRESHOLDS = Array.from({ length: 10 }, (_, i) => 100 * 2 ** i);
export const MAX_LEVEL = LEVEL_THRESHOLDS.length;

export function levelOf(speed: number): number {
  let level = 0;
  for (const t of LEVEL_THRESHOLDS) if (speed >= t) level++;
  return level;
}

/** Seviye bandına göre gövde rengi: takım rengi → turuncu/camgöbeği → altın/mor → … → akkor. */
const PALETTES: Record<Team, { main: number; dark: number }[]> = {
  red: [
    { main: 0xff3b47, dark: 0x7a0d17 },
    { main: 0xff6a00, dark: 0x7a2a00 },
    { main: 0xffc400, dark: 0x8a5a00 },
    { main: 0xff2bd6, dark: 0x6d0a5c },
    { main: 0xfff1d6, dark: 0xd94a00 },
  ],
  blue: [
    { main: 0x2f8bff, dark: 0x0b3c80 },
    { main: 0x00d0ff, dark: 0x005a7a },
    { main: 0x9d6bff, dark: 0x3a1a80 },
    { main: 0x00ffb0, dark: 0x006b4a },
    { main: 0xe6f7ff, dark: 0x1f5fff },
  ],
};

export function paletteBand(level: number): number {
  if (level <= 2) return 0;
  if (level <= 4) return 1;
  if (level <= 6) return 2;
  if (level <= 8) return 3;
  return 4;
}

export function palette(team: Team, level: number) {
  return PALETTES[team][paletteBand(level)]!;
}

/** Seviyeye göre hangi efektlerin açık olduğu. */
export function effectsFor(level: number) {
  return {
    glowLayers: Math.min(level, 6),
    sparksPerSec: level >= 3 ? 12 + (level - 3) * 10 : 0,
    flamesPerSec: level >= 5 ? 30 + (level - 5) * 25 : 0,
    rainbowFlames: level >= 7,
    shockwave: level >= 9,
    rainbowBody: level >= 10,
    scale: 1 + level * 0.025,
  };
}

/** Ton döngüsü için HSV → RGB. */
export function hsv(h: number, s = 1, v = 1): number {
  const f = (n: number) => {
    const k = (n + h * 6) % 6;
    return v - v * s * Math.max(Math.min(k, 4 - k, 1), 0);
  };
  return (Math.round(f(5) * 255) << 16) | (Math.round(f(3) * 255) << 8) | Math.round(f(1) * 255);
}
