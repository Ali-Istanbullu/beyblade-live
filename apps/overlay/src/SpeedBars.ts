import { Container, Graphics, Text } from "pixi.js";
import type { GameState } from "@beyblade/shared";
import { BARS_Y, CENTER_W } from "./layout.js";
import { compact } from "./format.js";
import { levelOf, palette } from "./levels.js";
import { FONT, TEAM_COLOR, WIDTH } from "./theme.js";

const BAR_H = 34;

/** O4: iki takımın hızı ve çekişme çubuğu; Y1 ile üst ortada, yan kutuların arasında. */
export class SpeedBars extends Container {
  private readonly bar = new Graphics();
  private readonly red = value(TEAM_COLOR.red);
  private readonly blue = value(TEAM_COLOR.blue);
  private shownShare = 0.5;

  constructor() {
    super();
    const left = (WIDTH - CENTER_W) / 2;
    this.y = BARS_Y;
    this.red.position.set(left, 0);
    this.blue.anchor.set(1, 0);
    this.blue.position.set(left + CENTER_W, 0);
    this.bar.position.set(left, 64);
    this.addChild(this.red, this.blue, this.bar);
  }

  update(state: GameState, dtSec: number): void {
    const red = state.teams.red.speed;
    const blue = state.teams.blue.speed;
    this.red.text = compact(red);
    this.blue.text = compact(blue);
    // Çubuk ve sayı, topacın o anki seviye rengini alır (kırmızı → turuncu → altın …).
    const redColor = palette("red", levelOf(red)).main;
    const blueColor = palette("blue", levelOf(blue)).main;
    this.red.style.fill = redColor;
    this.blue.style.fill = blueColor;

    const target = red + blue > 0 ? red / (red + blue) : 0.5;
    this.shownShare += (target - this.shownShare) * Math.min(dtSec * 6, 1);

    const split = CENTER_W * this.shownShare;
    this.bar.clear();
    this.bar.roundRect(0, 0, CENTER_W, BAR_H, BAR_H / 2).fill({ color: 0x000000, alpha: 0.4 });
    this.bar.roundRect(0, 0, Math.max(split, BAR_H), BAR_H, BAR_H / 2).fill({ color: redColor });
    this.bar.roundRect(split, 0, Math.max(CENTER_W - split, BAR_H), BAR_H, BAR_H / 2).fill({ color: blueColor });
    this.bar.rect(split - 3, -6, 6, BAR_H + 12).fill({ color: 0xffffff });
  }
}

function value(color: number): Text {
  return new Text({
    text: "0",
    style: { fontFamily: FONT, fontSize: 50, fontWeight: "900", fill: color, stroke: { color: 0x000000, width: 6 } },
  });
}
