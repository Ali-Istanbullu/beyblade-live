import { giftUnitGain, REAL_GIFTS, type GameConfig } from "@beyblade/shared";
import { compact } from "./format.js";
import { LEFT_BOX_X } from "./layout.js";
import { SideBox } from "./SideBox.js";

/**
 * Y2: izleyici hangi hediyenin ve yorumun takımına ne kadar hız kazandırdığını görsün.
 * Değerler game-server ayarlarından hesaplanır (F1): min(taban × elmas, üst sınır); yorum: commentSpeedGain.
 */
export class GiftTable extends SideBox {
  constructor() {
    super(LEFT_BOX_X, "KATKI → HIZ");
    this.footer.text = "Takımını seç:\nKIRMIZI ya da MAVİ yaz";
  }

  update(config: GameConfig | null): void {
    REAL_GIFTS.forEach((g, i) => {
      const row = this.rows[i]!;
      row.left.text = g.label;
      if (!config) return void (row.right.text = "");
      const raw = giftUnitGain(config, g.giftName, g.diamondCount);
      row.right.text = `+${compact(Math.min(raw, config.perGiftCap))}`;
      // Üst sınıra takılan hediye turuncu görünür.
      row.right.style.fill = raw >= config.perGiftCap ? 0xff9b3d : 0xffe066;
    });

    // Son satır: yorum katkısı ve bekleme süresi (G7, M22).
    const row = this.rows[REAL_GIFTS.length]!;
    if (!config) {
      row.left.text = "Yorum";
      row.right.text = "";
      return;
    }
    const sec = Math.round(config.commentCooldownMs / 1000);
    row.left.text = sec > 0 ? `Yorum (${sec} sn)` : "Yorum";
    row.right.text = `+${compact(config.commentSpeedGain)}`;
    row.right.style.fill = 0x7fe0ff;
  }
}
