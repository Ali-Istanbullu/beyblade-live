/**
 * M12: TikTok seri hediyelerde her adımda artan `repeatCount` ile yeni olay gönderir,
 * seri bitince bir olay daha (`repeatEnd`) gelir. Bu sınıf her olay için yalnızca
 * YENİ eklenen adet sayısını döndürür; böylece aynı hediye iki kez sayılmaz.
 */
export class GiftStreakTracker {
  private readonly lastCounts = new Map<string, number>();

  /**
   * @param key       kullanıcı + hediye (+ grup) için benzersiz anahtar
   * @param repeatCount TikTok'un o ana kadarki toplam adedi
   * @param streakable  seri yapılabilen hediye mi (TikTok'ta gift.type === 1)
   * @param repeatEnd   seri bitti mi
   * @returns bu olayla eklenen adet (0 olabilir)
   */
  delta(key: string, repeatCount: number, streakable: boolean, repeatEnd: boolean): number {
    const count = Math.max(repeatCount, 1);
    if (!streakable) return count;

    const previous = this.lastCounts.get(key) ?? 0;
    const added = Math.max(count - previous, 0);

    if (repeatEnd) this.lastCounts.delete(key);
    else this.lastCounts.set(key, Math.max(previous, count));

    return added;
  }

  get openStreaks(): number {
    return this.lastCounts.size;
  }
}
