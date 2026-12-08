/**
 * Gerçek TikTok hediyeleri ve jeton (elmas) değerleri; admin simülatörü ve overlay'deki hediye tablosu (Y2) kullanır.
 * - Rose: 8 Aralık 2026'da canlı bir yayında yakalanan gerçek olaydan (giftId 5655, diamondCount 1).
 * - Diğerleri: birbirini doğrulayan birden fazla 2026 kaynağı (coingate.com, growthscribe.com, captions.ai).
 * TikTok Universe kaynaklarda bölgeye göre 34.999 / 44.999 diye çeliştiği için alınmadı.
 */
export const REAL_GIFTS = [
  { giftName: "Rose", label: "Gül", diamondCount: 1 },
  { giftName: "Finger Heart", label: "Parmak Kalp", diamondCount: 5 },
  { giftName: "Doughnut", label: "Donut", diamondCount: 30 },
  { giftName: "Galaxy", label: "Galaksi", diamondCount: 1_000 },
  { giftName: "Lion", label: "Aslan", diamondCount: 29_999 },
] as const;
