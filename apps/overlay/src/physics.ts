import type { Team } from "@beyblade/shared";

/**
 * V2: kendi yazdığımız basit 2D fizik. G20: tamamen görsel; oyunun sonucunu etkilemez.
 */
export interface Body {
  team: Team;
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  mass: number;
  /** Hücum ederken yörüngeye çeken yay kapalıdır (sn). */
  charging: number;
  /** Arenadan atıldı (G19): duvar ve yörünge yok. */
  out: boolean;
}

export interface PhysicsEvent {
  kind: "collision" | "wall";
  x: number;
  y: number;
  /** Çarpışmanın şiddeti (px/sn). */
  strength: number;
  /** Etkilenen takımlar ve her birine düşen sarsıntı payı. */
  hits: { team: Team; amount: number }[];
}

type Finale = { winner: Team | null; t: number; knocked: boolean };

const OTHER: Record<Team, Team> = { red: "blue", blue: "red" };
const RESTITUTION = 0.9;
const WALL_RESTITUTION = 0.75;

export class ArenaPhysics {
  readonly bodies: Record<Team, Body>;
  private readonly angles: Record<Team, number> = { red: Math.PI, blue: 0 };
  private finale: Finale | null = null;

  constructor(
    private readonly cx: number,
    private readonly cy: number,
    private readonly R: number,
  ) {
    this.bodies = { red: this.newBody("red"), blue: this.newBody("blue") };
    this.reset();
  }

  /** Yeni tur: ikisi de arenaya, karşılıklı konumlara döner. */
  reset(): void {
    this.finale = null;
    this.angles.red = Math.PI;
    this.angles.blue = 0;
    for (const team of ["red", "blue"] as const) {
      const b = this.bodies[team];
      const a = this.angles[team];
      b.x = this.cx + Math.cos(a) * this.R * 0.4;
      b.y = this.cy + Math.sin(a) * this.R * 0.4;
      b.vx = b.vy = 0;
      b.charging = 0;
      b.out = false;
    }
  }

  get inFinale(): boolean {
    return this.finale !== null;
  }

  /** V3: hücum. strength 0–1. */
  charge(team: Team, strength: number): void {
    const me = this.bodies[team];
    const foe = this.bodies[OTHER[team]];
    if (me.out || foe.out) return;
    const dx = foe.x - me.x;
    const dy = foe.y - me.y;
    const d = Math.hypot(dx, dy) || 1;
    const impulse = 500 + 1100 * Math.min(Math.max(strength, 0), 1);
    me.vx += (dx / d) * impulse;
    me.vy += (dy / d) * impulse;
    me.charging = 0.6;
  }

  /** G19 / V4: tur bitti. winner null ise berabere. */
  startFinale(winner: Team | null): void {
    if (this.finale) return;
    this.finale = { winner, t: 0, knocked: false };
  }

  step(dtRaw: number, speeds: Record<Team, number>, levels: Record<Team, number>): PhysicsEvent[] {
    const events: PhysicsEvent[] = [];
    const dt = Math.min(dtRaw, 1 / 30);
    const sub = 2;
    const h = dt / sub;

    for (const team of ["red", "blue"] as const) this.bodies[team].mass = 1 + levels[team] * 0.25;
    this.updateFinale(dt);

    for (let s = 0; s < sub; s++) {
      for (const team of ["red", "blue"] as const) this.steer(team, h, speeds, levels);
      this.collide(events);
      for (const team of ["red", "blue"] as const) this.walls(this.bodies[team], events);
    }
    return events;
  }

  private steer(team: Team, h: number, speeds: Record<Team, number>, levels: Record<Team, number>): void {
    const b = this.bodies[team];
    b.charging = Math.max(b.charging - h, 0);

    let k = 9;
    let c = 3;
    let targetR: number;
    if (this.finale) {
      const { winner } = this.finale;
      if (winner === null || team !== winner) {
        // Kaybeden ya da berabere: yörüngeyi bırakır, sürtünmeyle yavaşlar.
        k = 0;
        c = winner === null ? 1.6 : 0.8;
      }
      targetR = 0; // kazanan merkeze yerleşir
    } else {
      // V5: öndeki merkeze yakın ve hızlı, geride kalan dışarıda ve yavaş.
      const total = speeds.red + speeds.blue;
      const share = total > 0 ? speeds[team] / total : 0.5;
      const lead = Math.min(Math.max((share - 0.5) * 4, -1), 1);
      targetR = this.R * (0.42 - 0.14 * lead);
      this.angles[team] += (0.45 + 0.1 * levels[team] + 0.25 * Math.max(lead, 0)) * h;
    }

    if (b.out) {
      b.x += b.vx * h;
      b.y += b.vy * h;
      return;
    }
    if (b.charging > 0) {
      k = 0;
      c = 0.4;
    }

    const a = this.angles[team];
    const tx = this.cx + Math.cos(a) * targetR;
    const ty = this.cy + Math.sin(a) * targetR;
    b.vx += ((tx - b.x) * k - b.vx * c) * h;
    b.vy += ((ty - b.y) * k - b.vy * c) * h;
    b.x += b.vx * h;
    b.y += b.vy * h;
  }

  private collide(events: PhysicsEvent[]): void {
    const a = this.bodies.red;
    const b = this.bodies.blue;
    if (a.out || b.out) return;
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const d = Math.hypot(dx, dy);
    const minD = a.r + b.r;
    if (d >= minD || d === 0) return;

    const nx = dx / d;
    const ny = dy / d;
    // Üst üste binmeyi kütle oranında ayır.
    const overlap = minD - d;
    const total = a.mass + b.mass;
    a.x -= nx * overlap * (b.mass / total);
    a.y -= ny * overlap * (b.mass / total);
    b.x += nx * overlap * (a.mass / total);
    b.y += ny * overlap * (a.mass / total);

    const vrel = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
    if (vrel >= 0) return;
    const j = (-(1 + RESTITUTION) * vrel) / (1 / a.mass + 1 / b.mass);
    a.vx -= (j / a.mass) * nx;
    a.vy -= (j / a.mass) * ny;
    b.vx += (j / b.mass) * nx;
    b.vy += (j / b.mass) * ny;

    // G19: finalde ilk temasta kaybeden arenadan fırlatılır.
    if (this.finale?.winner && !this.finale.knocked) {
      const loser = this.bodies[OTHER[this.finale.winner]];
      const dir = loser === b ? 1 : -1;
      loser.vx = nx * dir * 2600;
      loser.vy = ny * dir * 2600;
      loser.out = true;
      this.finale.knocked = true;
    }

    events.push({
      kind: "collision",
      x: a.x + nx * a.r,
      y: a.y + ny * a.r,
      strength: -vrel,
      hits: [
        { team: "red", amount: j / a.mass },
        { team: "blue", amount: j / b.mass },
      ],
    });
  }

  private walls(b: Body, events: PhysicsEvent[]): void {
    if (b.out) return;
    const dx = b.x - this.cx;
    const dy = b.y - this.cy;
    const d = Math.hypot(dx, dy);
    if (d + b.r <= this.R || d === 0) return;
    const nx = dx / d;
    const ny = dy / d;
    b.x = this.cx + nx * (this.R - b.r);
    b.y = this.cy + ny * (this.R - b.r);
    const vn = b.vx * nx + b.vy * ny;
    if (vn <= 0) return;
    b.vx -= (1 + WALL_RESTITUTION) * vn * nx;
    b.vy -= (1 + WALL_RESTITUTION) * vn * ny;
    b.charging = 0;
    events.push({ kind: "wall", x: this.cx + nx * this.R, y: this.cy + ny * this.R, strength: vn, hits: [{ team: b.team, amount: vn }] });
  }

  private updateFinale(dt: number): void {
    const f = this.finale;
    if (!f) return;
    f.t += dt;
    // Kazanan, kaybedeni atana kadar her 0,7 sn'de bir tam güçle hücum eder.
    if (f.winner && !f.knocked && this.bodies[f.winner].charging <= 0 && f.t > 0.4) {
      this.charge(f.winner, 1);
    }
  }

  private newBody(team: Team): Body {
    return { team, x: 0, y: 0, vx: 0, vy: 0, r: 100, mass: 1, charging: 0, out: false };
  }
}
