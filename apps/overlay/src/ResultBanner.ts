import { Container, Graphics, Text } from "pixi.js";
import type { GameState, RoundResult } from "@beyblade/shared";
import { FONT, TEAM_COLOR, TEAM_LABEL, WIDTH } from "./theme.js";

/** Tur bitince arenanın üstünde kazananı ve yeni tura kalan süreyi gösterir (K19, K21). */
export class ResultBanner extends Container {
  private readonly bg = new Graphics();
  private readonly title = new Text({
    text: "",
    style: { fontFamily: FONT, fontSize: 96, fontWeight: "900", fill: 0xffffff, stroke: { color: 0x000000, width: 10 } },
  });
  private readonly sub = new Text({
    text: "",
    style: { fontFamily: FONT, fontSize: 44, fontWeight: "700", fill: 0xffffff },
  });
  private result: RoundResult | null = null;

  constructor() {
    super();
    this.title.anchor.set(0.5);
    this.sub.anchor.set(0.5);
    this.title.position.set(WIDTH / 2, -30);
    this.sub.position.set(WIDTH / 2, 70);
    this.addChild(this.bg, this.title, this.sub);
    this.visible = false;
  }

  show(result: RoundResult): void {
    this.result = result;
    const color = result.winner ? TEAM_COLOR[result.winner] : 0xffffff;
    this.title.text = result.winner ? `${TEAM_LABEL[result.winner]} KAZANDI!` : "BERABERE!";
    this.title.style.fill = color;
    this.bg.clear().roundRect(60, -130, WIDTH - 120, 270, 40).fill({ color: 0x000000, alpha: 0.75 })
      .roundRect(60, -130, WIDTH - 120, 270, 40).stroke({ width: 6, color });
    this.visible = true;
  }

  update(state: GameState, now: number): void {
    if (state.status !== "finished" || !state.roundId) {
      this.visible = false;
      return;
    }
    // Overlay tur bittikten sonra açıldıysa roundEnded'i kaçırmıştır; sonucu durumdan çıkar.
    if (this.result?.roundId !== state.roundId) {
      const { red, blue } = { red: state.teams.red.speed, blue: state.teams.blue.speed };
      this.show({ roundId: state.roundId, winner: red === blue ? null : red > blue ? "red" : "blue", finalSpeeds: { red, blue } });
    }
    this.visible = true;
    this.sub.text = state.nextRoundAt
      ? `Yeni tur ${Math.max(Math.ceil((state.nextRoundAt - now) / 1000), 0)} sn sonra`
      : "Sonraki tur bekleniyor";
  }
}
