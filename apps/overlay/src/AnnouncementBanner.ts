import { Container, Graphics, Text } from "pixi.js";
import { BANNER_MS } from "@beyblade/shared";
import { FONT, WIDTH } from "./theme.js";

const FADE_SEC = 0.35;
const PAD = 36;

/** D1: arenanın ortasında birkaç saniye görünen duyuru afişi. */
export class AnnouncementBanner extends Container {
  private readonly bg = new Graphics();
  private readonly text = new Text({
    text: "",
    style: {
      fontFamily: FONT,
      fontSize: 52,
      fontWeight: "900",
      fill: 0xffffff,
      align: "center",
      wordWrap: true,
      wordWrapWidth: WIDTH - 160 - 2 * PAD,
      stroke: { color: 0x000000, width: 6 },
    },
  });
  /** Duvar saati: kare hızı düşse de afiş tam süresinde kapanır. */
  private shownAt = 0;

  constructor() {
    super();
    this.text.anchor.set(0.5);
    this.text.x = WIDTH / 2;
    this.addChild(this.bg, this.text);
    this.visible = false;
  }

  show(message: string): void {
    this.text.text = message;
    const h = this.text.height + 2 * PAD;
    this.bg.clear()
      .roundRect(80, -h / 2, WIDTH - 160, h, 32).fill({ color: 0x1a1030, alpha: 0.88 })
      .roundRect(80, -h / 2, WIDTH - 160, h, 32).stroke({ width: 6, color: 0xffe066 });
    this.shownAt = Date.now();
    this.visible = true;
  }

  update(now: number): void {
    if (!this.visible) return;
    const elapsed = (now - this.shownAt) / 1000;
    const remaining = BANNER_MS / 1000 - elapsed;
    this.alpha = Math.max(Math.min(elapsed / FADE_SEC, remaining / FADE_SEC, 1), 0);
    if (remaining <= 0) this.visible = false;
  }
}
