import { Container, Text } from "pixi.js";
import { FONT } from "./theme.js";

/** "SEVİYE 5!" gibi yükselip sönen yazılar. */
export class FloatingTexts extends Container {
  private readonly items: { t: Text; age: number }[] = [];

  spawn(text: string, x: number, y: number, color: number): void {
    const t = new Text({
      text,
      style: { fontFamily: FONT, fontSize: 56, fontWeight: "900", fill: color, stroke: { color: 0x000000, width: 8 } },
    });
    t.anchor.set(0.5);
    t.position.set(x, y);
    this.addChild(t);
    this.items.push({ t, age: 0 });
  }

  update(dt: number): void {
    for (let i = this.items.length - 1; i >= 0; i--) {
      const it = this.items[i]!;
      it.age += dt;
      it.t.y -= 90 * dt;
      it.t.alpha = Math.max(1 - it.age / 1.3, 0);
      it.t.scale.set(1 + Math.min(it.age * 3, 0.3));
      if (it.age >= 1.3) {
        this.removeChild(it.t);
        it.t.destroy();
        this.items.splice(i, 1);
      }
    }
  }
}
