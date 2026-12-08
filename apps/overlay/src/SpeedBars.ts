import { Container, Graphics, Text } from "pixi.js";
import type { GameState } from "@beyblade/shared";
import { FONT, TEAM_COLOR, TEAM_LABEL, WIDTH } from "./theme.js";

const BAR_W = 960;
const BAR_H = 56;

/** O4: iki takımın hızı sayı olarak ve tek bir çekişme çubuğunda. */
export class SpeedBars extends Container {
  private readonly bar = new Graphics();
  private readonly redLabel = label(TEAM_LABEL.red, TEAM_COLOR.red);
  private readonly blueLabel = label(TEAM_LABEL.blue, TEAM_COLOR.blue);
  private readonly redValue = value(TEAM_COLOR.red);
  private readonly blueValue = value(TEAM_COLOR.blue);
  /** Ekrandaki oran yumuşak geçsin diye hedefe doğru kayar. */
  private shownShare = 0.5;

  constructor() {
    super();
    const left = (WIDTH - BAR_W) / 2;
    this.redLabel.position.set(left, 0);
    this.blueLabel.anchor.set(1, 0);
    this.blueLabel.position.set(left + BAR_W, 0);
    this.redValue.position.set(left, 60);
    this.blueValue.anchor.set(1, 0);
    this.blueValue.position.set(left + BAR_W, 60);
    this.bar.position.set(left, 150);
    this.addChild(this.redLabel, this.blueLabel, this.redValue, this.blueValue, this.bar);
  }

  update(state: GameState, dtSec: number): void {
    const red = state.teams.red.speed;
    const blue = state.teams.blue.speed;
    this.redValue.text = Math.round(red).toLocaleString("tr-TR");
    this.blueValue.text = Math.round(blue).toLocaleString("tr-TR");

    const target = red + blue > 0 ? red / (red + blue) : 0.5;
    this.shownShare += (target - this.shownShare) * Math.min(dtSec * 6, 1);

    const split = BAR_W * this.shownShare;
    this.bar.clear();
    this.bar.roundRect(0, 0, BAR_W, BAR_H, BAR_H / 2).fill({ color: 0x000000, alpha: 0.4 });
    this.bar.roundRect(0, 0, Math.max(split, BAR_H), BAR_H, BAR_H / 2).fill({ color: TEAM_COLOR.red });
    this.bar.roundRect(split, 0, Math.max(BAR_W - split, BAR_H), BAR_H, BAR_H / 2).fill({ color: TEAM_COLOR.blue });
    this.bar.rect(split - 3, -8, 6, BAR_H + 16).fill({ color: 0xffffff });
  }
}

function label(text: string, color: number): Text {
  return new Text({ text, style: { fontFamily: FONT, fontSize: 40, fontWeight: "800", fill: color } });
}

function value(color: number): Text {
  return new Text({
    text: "0",
    style: { fontFamily: FONT, fontSize: 72, fontWeight: "900", fill: color, stroke: { color: 0x000000, width: 6 } },
  });
}
