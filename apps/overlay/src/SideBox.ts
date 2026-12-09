import { Container, Graphics, Text } from "pixi.js";
import { SIDE_BOX } from "./layout.js";
import { FONT } from "./theme.js";

/** Y1: üst köşelerdeki yarı saydam kutu (başlık + satırlar + alt not). */
export class SideBox extends Container {
  readonly rows: { left: Text; right: Text; dot: Graphics }[] = [];
  readonly footer: Text;

  constructor(x: number, title: string) {
    super();
    this.position.set(x, SIDE_BOX.y);
    const bg = new Graphics().roundRect(0, 0, SIDE_BOX.w, SIDE_BOX.h, 22).fill({ color: 0x000000, alpha: 0.5 });
    const t = new Text({ text: title, style: { fontFamily: FONT, fontSize: 30, fontWeight: "900", fill: 0xffe066, letterSpacing: 1 } });
    t.anchor.set(0.5, 0);
    t.position.set(SIDE_BOX.w / 2, 10);
    this.addChild(bg, t);

    for (let i = 0; i < SIDE_BOX.rows; i++) {
      const y = 52 + i * SIDE_BOX.rowH;
      const dot = new Graphics();
      dot.position.set(18, y + 17);
      const left = new Text({ text: "", style: { fontFamily: FONT, fontSize: 30, fontWeight: "700", fill: 0xffffff } });
      left.position.set(34, y);
      const right = new Text({ text: "", style: { fontFamily: FONT, fontSize: 30, fontWeight: "900", fill: 0xffe066 } });
      right.anchor.set(1, 0);
      right.position.set(SIDE_BOX.w - 14, y);
      this.addChild(dot, left, right);
      this.rows.push({ left, right, dot });
    }
    this.footer = new Text({ text: "", style: { fontFamily: FONT, fontSize: 22, fontWeight: "800", fill: 0xc9cfe8, align: "center" } });
    this.footer.anchor.set(0.5, 1);
    this.footer.position.set(SIDE_BOX.w / 2, SIDE_BOX.h - 8);
    this.addChild(this.footer);
  }
}
