import { Container, Graphics } from "pixi.js";
import type { Team } from "@beyblade/shared";
import { effectsFor, hsv, levelOf, palette, paletteBand } from "./levels.js";
import { Particles } from "./Particles.js";
import { spinRate } from "./theme.js";

export const BASE_RADIUS = 100;
const BLADES = 4;
const TRAIL_COUNT = 3;

/**
 * O3 + G16: kodla çizilmiş özgün topaç. Seviye yükseldikçe rengi değişir, parlar,
 * kıvılcım ve alev saçar, alevler gökkuşağına döner, şok dalgası yayar.
 * Konumu fizik belirler (physics.ts); bu sınıf yalnızca görünüşten sorumlu.
 */
export class Spinner extends Container {
  private readonly glow = new Graphics();
  private readonly shock = new Graphics();
  private readonly trails: Container[] = [];
  private readonly body = new Container();
  private readonly particles: Particles;
  private speed = 0;
  private level = 0;
  private band = -1;
  private time = 0;
  private shakeTime = 0;
  private shakeAmp = 0;
  private shockPhase = 0;
  /** Final animasyonu için: 1 normal dönüş, 0 durmuş. */
  spinFactor = 1;
  /** 0 dik, 1 tamamen yatmış (V4: berabere devrilme). */
  tilt = 0;

  /** Seviye atladığında çağrılır (main'de yazı ve patlama efekti için). */
  onLevelUp: ((level: number) => void) | null = null;

  constructor(readonly team: Team) {
    super();
    this.particles = new Particles();
    this.addChild(this.shock, this.glow);
    for (let i = 0; i < TRAIL_COUNT; i++) {
      const t = new Container();
      t.alpha = 0;
      this.trails.push(t);
      this.addChild(t);
    }
    this.addChild(this.body, this.particles);
    this.redraw();
  }

  get radius(): number {
    return BASE_RADIUS * effectsFor(this.level).scale;
  }

  setSpeed(speed: number): void {
    this.speed = speed;
    const level = levelOf(speed);
    if (level > this.level) this.onLevelUp?.(level);
    this.level = level;
    if (paletteBand(level) !== this.band) this.redraw();
  }

  /** G18: çarpışmada sarsılma. */
  shake(amount: number): void {
    this.shakeTime = 0.35;
    this.shakeAmp = Math.min(Math.max(this.shakeAmp, amount / 60), 22);
  }

  update(dtSec: number): void {
    this.time += dtSec;
    const fx = effectsFor(this.level);
    const rate = spinRate(this.speed) * this.spinFactor;
    this.body.rotation += rate * dtSec;

    const trailAlpha = Math.min(rate / 38, 1) * 0.35;
    this.trails.forEach((t, i) => {
      t.rotation = this.body.rotation - (i + 1) * 0.12 * Math.min(rate / 10, 1);
      t.alpha = trailAlpha / (i + 1);
    });

    // Sarsıntı + hafif yalpalama (yavaşladıkça artar).
    this.shakeTime = Math.max(this.shakeTime - dtSec, 0);
    const shake = this.shakeTime > 0 ? this.shakeAmp * (this.shakeTime / 0.35) : 0;
    const wobble = 4 / (1 + this.speed / 50) + (1 - this.spinFactor) * 10;
    this.body.x = Math.sin(this.time * 7) * wobble + (Math.random() - 0.5) * shake;
    this.body.y = Math.cos(this.time * 5) * wobble + (Math.random() - 0.5) * shake;

    const s = fx.scale;
    this.body.scale.set(s, s * (1 - this.tilt * 0.55));
    this.trails.forEach((t) => t.scale.set(s, s * (1 - this.tilt * 0.55)));
    this.body.tint = fx.rainbowBody ? hsv((this.time * 0.25) % 1, 0.35, 1) : 0xffffff;

    const r = this.radius;
    const active = this.spinFactor > 0.3;
    this.drawGlow(fx.glowLayers, r);
    this.drawShock(fx.shockwave && active, r, dtSec);
    if (active && fx.sparksPerSec > 0) this.particles.emitSparks(r, dtSec, fx.sparksPerSec);
    if (active && fx.flamesPerSec > 0) {
      const color = fx.rainbowFlames ? () => hsv(Math.random(), 1, 1) : undefined;
      this.particles.emitFlames(r, dtSec, fx.flamesPerSec, palette(this.team, this.level).main, color);
    }
    this.particles.update(dtSec);
  }

  private drawGlow(layers: number, r: number): void {
    this.glow.clear();
    if (layers === 0 || this.spinFactor < 0.3) return;
    const pulse = 0.5 + 0.5 * Math.sin(this.time * 6);
    const color = palette(this.team, this.level).main;
    for (let i = 0; i < layers; i++) {
      this.glow
        .circle(0, 0, r + 14 + i * 12 + pulse * 6)
        .stroke({ width: 9, color, alpha: (0.3 - i * 0.04) * (0.6 + 0.4 * pulse) });
    }
  }

  private drawShock(on: boolean, r: number, dt: number): void {
    this.shock.clear();
    if (!on) return;
    this.shockPhase = (this.shockPhase + dt / 1.2) % 1;
    const rr = r + this.shockPhase * 220;
    this.shock.circle(0, 0, rr).stroke({ width: 8, color: 0xffffff, alpha: 0.5 * (1 - this.shockPhase) });
  }

  private redraw(): void {
    this.band = paletteBand(this.level);
    const { main, dark } = palette(this.team, this.level);
    this.body.removeChildren().forEach((c) => c.destroy());
    this.body.addChild(drawTop(main, dark));
    for (const t of this.trails) {
      t.removeChildren().forEach((c) => c.destroy());
      t.addChild(drawTop(main, dark));
    }
  }
}

function drawTop(main: number, dark: number): Graphics {
  const R = BASE_RADIUS;
  const g = new Graphics();
  g.circle(0, 0, R).fill({ color: dark });
  g.circle(0, 0, R).stroke({ width: 5, color: 0xffffff, alpha: 0.25 });
  for (let i = 0; i < BLADES; i++) {
    const a = (i / BLADES) * Math.PI * 2;
    const pts: number[] = [];
    for (const [r, da] of [[R * 0.45, -0.35], [R * 1.08, -0.05], [R * 0.98, 0.32], [R * 0.5, 0.42]] as const) {
      pts.push(Math.cos(a + da) * r, Math.sin(a + da) * r);
    }
    g.poly(pts).fill({ color: main });
    g.poly(pts).stroke({ width: 3, color: 0xffffff, alpha: 0.5 });
  }
  g.circle(0, 0, R * 0.5).fill({ color: 0x1a1d24 });
  g.circle(0, 0, R * 0.5).stroke({ width: 4, color: main });
  g.circle(0, 0, R * 0.22).fill({ color: main });
  g.circle(0, 0, R * 0.1).fill({ color: 0xffffff });
  g.rect(-5, -R * 0.46, 10, R * 0.2).fill({ color: 0xffffff, alpha: 0.85 });
  return g;
}
