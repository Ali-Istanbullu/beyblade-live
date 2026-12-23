import { WIDTH } from "./theme.js";

/**
 * Y1: TikTok'ta üstte profil/takip satırı, altta üçte birde canlı yorumlar var.
 * Önemli her şey yukarıda; alttaki üçte bir (y > ~1280) chat'e bırakılır, oraya yalnızca
 * sağa yaslı kısa bildirimler düşer (yorumlar soldan akar).
 */
export const TOP = 118; // üstteki profil satırının altı
/** Yazılar okunur olsun diye büyütüldü; köşeler arenanın dairesine taşmaz. */
export const SIDE_BOX = { w: 300, h: 360, y: TOP, rows: 6, rowH: 40 };
export const LEFT_BOX_X = 16;
export const RIGHT_BOX_X = WIDTH - 16 - SIDE_BOX.w;
export const CENTER_W = WIDTH - 2 * (SIDE_BOX.w + 32);
export const BARS_Y = 290;
export const HIGHLIGHTS_Y = 1300;
/** D1: kayan duyuru şeridi, hız çubuğunun altında (orta sütun). */
export const TICKER_Y = 396;
export const TICKER_H = 46;
