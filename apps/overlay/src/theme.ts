import type { Team } from "@beyblade/shared";

/** O1: TikTok dikey çözünürlüğü. Tarayıcı kaynağını da 1080×1920 ayarla. */
export const WIDTH = 1080;
export const HEIGHT = 1920;

export const FONT = "'Segoe UI', 'Inter', system-ui, sans-serif";

export const TEAM_COLOR: Record<Team, number> = { red: 0xff3b47, blue: 0x2f8bff };
export const TEAM_DARK: Record<Team, number> = { red: 0x7a0d17, blue: 0x0b3c80 };
export const TEAM_LABEL: Record<Team, string> = { red: "KIRMIZI", blue: "MAVİ" };

/**
 * O4: hız kademeleri. Kademe yükseldikçe topaç görünüşü değişir:
 * 0 sade, 1 parlama halkası, 2 kıvılcım, 3 alev.
 * Eşikler başlangıç değeri; simülatörle test edip buradan ayarla.
 */
export const SPEED_TIERS = [100, 300, 600] as const;

export function tierOf(speed: number): 0 | 1 | 2 | 3 {
  if (speed >= SPEED_TIERS[2]) return 3;
  if (speed >= SPEED_TIERS[1]) return 2;
  if (speed >= SPEED_TIERS[0]) return 1;
  return 0;
}

/** Hız → dönüş (radyan/sn). Hız ne olursa olsun göz takip edebilsin diye üst sınırlı. */
export function spinRate(speed: number): number {
  return Math.min(1.5 + speed * 0.04, 45);
}
