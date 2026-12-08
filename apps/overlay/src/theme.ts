import type { Team } from "@beyblade/shared";

/** O1: TikTok dikey çözünürlüğü. Tarayıcı kaynağını da 1080×1920 ayarla. */
export const WIDTH = 1080;
export const HEIGHT = 1920;

export const FONT = "'Segoe UI', 'Inter', system-ui, sans-serif";

export const TEAM_COLOR: Record<Team, number> = { red: 0xff3b47, blue: 0x2f8bff };
export const TEAM_DARK: Record<Team, number> = { red: 0x7a0d17, blue: 0x0b3c80 };
export const TEAM_LABEL: Record<Team, string> = { red: "KIRMIZI", blue: "MAVİ" };

/**
 * Hız → dönüş (radyan/sn). Bundan hızlı dönen şey ekranda geri dönüyor gibi görünür (stroboskop etkisi),
 * bu yüzden üst sınırlı; hızın büyüklüğünü seviyeler gösterir (levels.ts).
 */
export function spinRate(speed: number): number {
  return Math.min(1.5 + speed * 0.04, 38);
}
