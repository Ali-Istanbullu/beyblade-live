import { Container, Text } from "pixi.js";
import type { GameState } from "@beyblade/shared";
import { TOP } from "./layout.js";
import { FONT, WIDTH } from "./theme.js";

/** Üst orta: başlık ve kalan süre (Y1: yan kutuların arasında, kompakt). */
export class Header extends Container {
  private readonly title = new Text({
    text: "KIRMIZI  vs  MAVİ",
    style: { fontFamily: FONT, fontSize: 38, fontWeight: "900", fill: 0xffffff, letterSpacing: 3 },
  });
  private readonly timer = new Text({
    text: "--:--",
    style: { fontFamily: FONT, fontSize: 92, fontWeight: "900", fill: 0xffe066 },
  });

  constructor() {
    super();
    this.title.anchor.set(0.5, 0);
    this.title.position.set(WIDTH / 2, TOP + 4);
    this.timer.anchor.set(0.5, 0);
    this.timer.position.set(WIDTH / 2, TOP + 44);
    this.addChild(this.title, this.timer);
  }

  update(state: GameState, now: number): void {
    if (state.status === "running" && state.endsAt) {
      this.timer.text = formatMs(state.endsAt - now);
      this.timer.style.fill = state.endsAt - now <= 10_000 ? 0xff5c5c : 0xffe066;
      this.timer.style.fontSize = 92;
    } else {
      this.timer.text = state.status === "finished" ? "TUR BİTTİ" : "BEKLENİYOR";
      this.timer.style.fill = state.status === "finished" ? 0xffffff : 0xc9cfe8;
      this.timer.style.fontSize = 64;
    }
  }
}

function formatMs(ms: number): string {
  const total = Math.max(Math.ceil(ms / 1000), 0);
  return `${String(Math.floor(total / 60)).padStart(2, "0")}:${String(total % 60).padStart(2, "0")}`;
}
