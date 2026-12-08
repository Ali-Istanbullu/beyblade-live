import { REAL_GIFTS, type GameConfig } from "@beyblade/shared";
import { compact } from "./format.js";
import { LEFT_BOX_X } from "./layout.js";
import { SideBox } from "./SideBox.js";

/**
 * Y2: izleyici hangi hediyenin takımına ne kadar hız kazandırdığını görsün.
 * Değerler game-server ayarlarından hesaplanır (F1): min(taban × elmas, üst sınır).
 */
export class GiftTable extends SideBox {
  constructor() {
    super(LEFT_BOX_X, "HEDİYE → HIZ");
    this.footer.text = "Takımını seç:\nKIRMIZI ya da MAVİ yaz";
  }

  update(config: GameConfig | null): void {
    REAL_GIFTS.forEach((g, i) => {
      const row = this.rows[i]!;
      row.left.text = g.label;
      if (!config) {
        row.right.text = "";
        return;
      }
      const raw = config.baseGain * g.diamondCount;
      const capped = raw >= config.perGiftCap;
      row.right.text = `+${compact(Math.min(raw, config.perGiftCap))}`;
      // Üst sınıra takılan hediye turuncu görünür; sınırı yükseltmek için admin → Ayarlar.
      row.right.style.fill = capped ? 0xff9b3d : 0xffe066;
    });
  }
}
