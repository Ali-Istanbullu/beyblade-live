import { Container, Graphics } from "pixi.js";
import type { Team } from "@beyblade/shared";
import { TEAM_COLOR, TEAM_DARK, spinRate, tierOf } from "./theme.js";
import { Particles } from "./Particles.js";

const RADIUS = 150;
const BLADES = 4;
const TRAIL_COUNT = 3;

/** O3: kodla çizilmiş özgün dönen topaç. Hız kademesine göre parlar, kıvılcım ve alev saçar (O4). */
export class Spinner extends Container {
  private readonly body = new Container();
  private readonly trails: Container[] = [];
  private readonly glow = new Graphics();
  private readonly particles: Particles;
  private speed = 0;
  private tier: 0 | 1 | 2 | 3 = 0;
  private time = 0;

  constructor(private readonly team: Team) {
    super();
    this.particles = new Particles(TEAM_COLOR[team]);

    this.addChild(this.glow);
    for (let i = 0; i < TRAIL_COUNT; i++) {
      const trail = drawTop(team);
      trail.alpha = 0;
      this.trails.push(trail);
      this.addChild(trail);
    }
    this.body.addChild(drawTop(team));
    this.addChild(this.body);
    this.addChild(this.particles);
  }

  setSpeed(speed: number): void {
    this.speed = speed;
    this.tier = tierOf(speed);
  }

  update(dtSec: number): void {
    this.time += dtSec;
    const rate = spinRate(this.speed);
    this.body.rotation += rate * dtSec;

    // Hareket izi: hızlandıkça arkada kalan soluk kopyalar belirginleşir.
    const trailAlpha = Math.min(rate / 45, 1) * 0.35;
    this.trails.forEach((t, i) => {
      t.rotation = this.body.rotation - (i + 1) * 0.12 * Math.min(rate / 10, 1);
      t.alpha = trailAlpha / (i + 1);
    });

    // Hafif sallanma: topaç hızlandıkça daha sabit durur.
    const wobble = 6 / (1 + this.speed / 50);
    this.body.x = Math.sin(this.time * 7) * wobble;
    this.body.y = Math.cos(this.time * 5) * wobble;

    this.drawGlow();
    if (this.tier >= 2) this.particles.emitSparks(RADIUS, dtSec, this.tier === 3 ? 40 : 18);
    if (this.tier === 3) this.particles.emitFlames(RADIUS, dtSec, 60);
    this.particles.update(dtSec);
  }

  private drawGlow(): void {
    this.glow.clear();
    if (this.tier === 0) return;
    const pulse = 0.5 + 0.5 * Math.sin(this.time * 6);
    const color = this.tier === 3 ? 0xffa21f : TEAM_COLOR[this.team];
    for (let i = 0; i < 4; i++) {
      this.glow
        .circle(0, 0, RADIUS + 18 + i * 14 + pulse * 8)
        .stroke({ width: 10, color, alpha: (0.28 - i * 0.06) * (0.6 + 0.4 * pulse) });
    }
  }
}

function drawTop(team: Team): Container {
  const c = new Container();
  const main = TEAM_COLOR[team];
  const dark = TEAM_DARK[team];
  const g = new Graphics();

  // Dış halka
  g.circle(0, 0, RADIUS).fill({ color: dark });
  g.circle(0, 0, RADIUS).stroke({ width: 6, color: 0xffffff, alpha: 0.25 });

  // Kanatlar
  for (let i = 0; i < BLADES; i++) {
    const a = (i / BLADES) * Math.PI * 2;
    const pts: number[] = [];
    for (const [r, da] of [[RADIUS * 0.45, -0.35], [RADIUS * 1.08, -0.05], [RADIUS * 0.98, 0.32], [RADIUS * 0.5, 0.42]] as const) {
      pts.push(Math.cos(a + da) * r, Math.sin(a + da) * r);
    }
    g.poly(pts).fill({ color: main });
    g.poly(pts).stroke({ width: 3, color: 0xffffff, alpha: 0.5 });
  }

  // Orta disk ve göbek
  g.circle(0, 0, RADIUS * 0.5).fill({ color: 0x1a1d24 });
  g.circle(0, 0, RADIUS * 0.5).stroke({ width: 5, color: main });
  g.circle(0, 0, RADIUS * 0.22).fill({ color: main });
  g.circle(0, 0, RADIUS * 0.1).fill({ color: 0xffffff });
  // Dönüşü belli eden işaret
  g.rect(-6, -RADIUS * 0.46, 12, RADIUS * 0.2).fill({ color: 0xffffff, alpha: 0.85 });

  c.addChild(g);
  return c;
}
