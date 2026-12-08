import { Container, Text } from "pixi.js";
import type { GameState } from "@beyblade/shared";
import { FONT, WIDTH } from "./theme.js";

/** Üst kısım: başlık, kalan süre, durum. */
export class Header extends Container {
  private readonly title = new Text({
    text: "KIRMIZI  vs  MAVİ",
    style: { fontFamily: FONT, fontSize: 64, fontWeight: "900", fill: 0xffffff, letterSpacing: 4 },
  });
  private readonly timer = new Text({
    text: "--:--",
    style: { fontFamily: FONT, fontSize: 120, fontWeight: "900", fill: 0xffe066 },
  });
  private readonly hint = new Text({
    text: "Takımını seç: sohbete KIRMIZI ya da MAVİ yaz",
    style: { fontFamily: FONT, fontSize: 36, fontWeight: "600", fill: 0xc9cfe8 },
  });

  constructor() {
    super();
    for (const [t, y] of [[this.title, 70], [this.timer, 190], [this.hint, 300]] as const) {
      t.anchor.set(0.5);
      t.position.set(WIDTH / 2, y);
      this.addChild(t);
    }
  }

  update(state: GameState, now: number): void {
    if (state.status === "running" && state.endsAt) {
      this.timer.text = formatMs(state.endsAt - now);
      this.timer.style.fill = state.endsAt - now <= 10_000 ? 0xff5c5c : 0xffe066;
    } else if (state.status === "finished") {
      this.timer.text = "TUR BİTTİ";
      this.timer.style.fill = 0xffffff;
    } else {
      this.timer.text = "BEKLENİYOR";
      this.timer.style.fill = 0xc9cfe8;
    }
  }
}

function formatMs(ms: number): string {
  const total = Math.max(Math.ceil(ms / 1000), 0);
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}
