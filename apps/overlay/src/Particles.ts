import { Container, Graphics } from "pixi.js";

interface Particle {
  g: Graphics;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  grow: number;
}

const MAX_PARTICLES = 260;

/** Kıvılcım ve alev parçacıkları. Bellek şişmesin diye havuz kullanır. */
export class Particles extends Container {
  private readonly live: Particle[] = [];
  private readonly pool: Graphics[] = [];
  private sparkDebt = 0;
  private flameDebt = 0;

  constructor(private readonly teamColor: number) {
    super();
  }

  emitSparks(radius: number, dtSec: number, perSec: number): void {
    this.sparkDebt += perSec * dtSec;
    while (this.sparkDebt >= 1) {
      this.sparkDebt -= 1;
      const a = Math.random() * Math.PI * 2;
      const speed = 380 + Math.random() * 320;
      // Kenardan teğet yönde fırlar
      this.spawn(
        Math.cos(a) * radius,
        Math.sin(a) * radius,
        -Math.sin(a) * speed,
        Math.cos(a) * speed,
        Math.random() < 0.5 ? 0xffffff : 0xffe066,
        3 + Math.random() * 2,
        0.35,
        -4,
      );
    }
  }

  emitFlames(radius: number, dtSec: number, perSec: number): void {
    this.flameDebt += perSec * dtSec;
    while (this.flameDebt >= 1) {
      this.flameDebt -= 1;
      const a = Math.random() * Math.PI * 2;
      const r = radius * (0.85 + Math.random() * 0.25);
      const colors = [0xff3d00, 0xff8a00, 0xffc400, this.teamColor];
      this.spawn(
        Math.cos(a) * r,
        Math.sin(a) * r,
        Math.cos(a) * 60,
        -180 - Math.random() * 160, // yukarı doğru yükselir
        colors[Math.floor(Math.random() * colors.length)]!,
        10 + Math.random() * 10,
        0.6 + Math.random() * 0.3,
        -14,
      );
    }
  }

  update(dtSec: number): void {
    for (let i = this.live.length - 1; i >= 0; i--) {
      const p = this.live[i]!;
      p.life -= dtSec;
      if (p.life <= 0) {
        this.removeChild(p.g);
        this.pool.push(p.g);
        this.live.splice(i, 1);
        continue;
      }
      p.g.x += p.vx * dtSec;
      p.g.y += p.vy * dtSec;
      const t = p.life / p.maxLife;
      p.g.alpha = t;
      p.g.scale.set(Math.max(1 + (1 - t) * p.grow * 0.1, 0.1));
    }
  }

  private spawn(x: number, y: number, vx: number, vy: number, color: number, size: number, life: number, grow: number): void {
    if (this.live.length >= MAX_PARTICLES) return;
    const g = this.pool.pop() ?? new Graphics();
    g.clear().circle(0, 0, size).fill({ color });
    g.position.set(x, y);
    g.alpha = 1;
    g.scale.set(1);
    g.blendMode = "add";
    this.addChild(g);
    this.live.push({ g, vx, vy, life, maxLife: life, grow });
  }
}
