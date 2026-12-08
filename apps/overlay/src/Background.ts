import { Container, Graphics } from "pixi.js";
import { HEIGHT, WIDTH } from "./theme.js";

export const ARENA_Y = 840; // arena küçülmedi (Y1); alt kenarı ≈1270, chat alanının hemen üstü
export const ARENA_R = 430;

/** O5: dolu arka plan ve arena çanağı. */
export class Background extends Container {
  constructor() {
    super();
    const g = new Graphics();
    // Dikey koyu geçiş: üst üste ince bantlarla
    const bands = 48;
    for (let i = 0; i < bands; i++) {
      const t = i / (bands - 1);
      const color = lerpColor(0x0d0f1a, 0x1c1030, t);
      g.rect(0, (HEIGHT / bands) * i, WIDTH, HEIGHT / bands + 1).fill({ color });
    }
    // Arena çanağı: iç içe halkalar
    for (let i = 0; i < 10; i++) {
      g.circle(WIDTH / 2, ARENA_Y, ARENA_R - i * 30).fill({ color: lerpColor(0x22263a, 0x2f3554, i / 9) });
    }
    g.circle(WIDTH / 2, ARENA_Y, ARENA_R).stroke({ width: 10, color: 0x8f9bff, alpha: 0.5 });
    g.circle(WIDTH / 2, ARENA_Y, ARENA_R + 14).stroke({ width: 3, color: 0x8f9bff, alpha: 0.25 });
    // Orta çizgi
    g.moveTo(WIDTH / 2, ARENA_Y - ARENA_R + 20).lineTo(WIDTH / 2, ARENA_Y + ARENA_R - 20)
      .stroke({ width: 4, color: 0xffffff, alpha: 0.08 });
    this.addChild(g);
  }
}

function lerpColor(a: number, b: number, t: number): number {
  const ch = (c: number, s: number) => (c >> s) & 0xff;
  const mix = (s: number) => Math.round(ch(a, s) + (ch(b, s) - ch(a, s)) * t);
  return (mix(16) << 16) | (mix(8) << 8) | mix(0);
}
