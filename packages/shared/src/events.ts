/**
 * Ingest'in Redis Stream'e yazdığı standart olaylar.
 * Kaynak (TikTok ya da simülatör) ne olursa olsun game-server bu biçimi görür (M6).
 */

export type EventSourceName = "tiktok" | "simulator";

interface BaseEvent {
  /** Olayın benzersiz kimliği; çift işlemeyi önlemek için kullanılır. */
  id: string;
  source: EventSourceName;
  /** Ingest'in olayı aldığı an (epoch ms). */
  receivedAt: number;
  /** TikTok'un sayısal kullanıcı kimliği (string olarak). */
  userId: string;
  /** @kullaniciadi */
  uniqueId: string;
  /** Ekranda gösterilecek isim. */
  nickname: string;
}

export interface ChatEvent extends BaseEvent {
  type: "chat";
  text: string;
}

export interface GiftEvent extends BaseEvent {
  type: "gift";
  giftId: number;
  giftName: string;
  /** Hediyenin tek adetinin elmas değeri (F1). */
  diamondCount: number;
  /**
   * Bu olayla gelen YENİ adet sayısı.
   * Seri (streak) hediyelerde ingest yalnızca artan farkı yazar (M12).
   */
  count: number;
}

export type GameEvent = ChatEvent | GiftEvent;
