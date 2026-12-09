/**
 * Admin panelinden değiştirilen oyun ayarları (G12).
 * Varsayılanlar yalnızca başlangıç noktasıdır; simülatörle test edip admin panelinden ayarlanacak.
 */
export interface GameConfig {
  /** F1: artış = min(baseGain × elmas × adet, perGiftCap) */
  baseGain: number;
  /** G5: tek bir hediye olayının verebileceği en fazla hız artışı. */
  perGiftCap: number;
  /** G6: saniyede sabit hız düşüşü. */
  decayPerSecond: number;
  /** F2: geçerli bir yorumun takıma kattığı hız. */
  commentSpeedGain: number;
  /** G7: aynı kişinin yorumunun tekrar puan alması için gereken süre. */
  commentCooldownMs: number;
  /** G9: tur süresi. */
  roundDurationSec: number;
  /** S13b: tur bitince yenisi kendiliğinden başlasın mı. */
  autoStartNextRound: boolean;
  /**
   * Formül yerine sabit değer verilen hediyeler: hediye adı → tek adetin hız artışı.
   * Gül yorumla (+1) aynı olmasın diye +2 (üst sınır yine uygulanır).
   */
  giftOverrides: Record<string, number>;
}

/** Tek adet hediyenin hız artışı (F1 + giftOverrides), üst sınır uygulanmadan. */
export function giftUnitGain(config: GameConfig, giftName: string, diamondCount: number): number {
  return config.giftOverrides[giftName] ?? config.baseGain * diamondCount;
}

export const DEFAULT_CONFIG: GameConfig = {
  baseGain: 1,
  perGiftCap: 500,
  decayPerSecond: 2,
  commentSpeedGain: 1,
  commentCooldownMs: 10_000,
  roundDurationSec: 600,
  autoStartNextRound: true,
  giftOverrides: { Rose: 2 },
};
