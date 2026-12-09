import { Container, Graphics, Text } from "pixi.js";
import type { Highlight } from "@beyblade/shared";
import { FONT, TEAM_COLOR, WIDTH } from "./theme.js";

/** O6: aynı anda en fazla 5 bildirim, her biri 4 saniye. Y1: sağa yaslı, chat soldan aktığı için. */
const MAX_VISIBLE = 5;
const LIFETIME_SEC = 4;
const ROW_H = 58;
const FADE_SEC = 0.4;

interface Card {
  view: Container;
  age: number;
}

export class Highlights extends Container {
  private readonly cards: Card[] = [];

  push(h: Highlight): void {
    const view = new Container();
    const chars = [...h.nickname];
    const name = chars.length > 16 ? `${chars.slice(0, 15).join("")}…` : h.nickname;
    const what = h.kind === "gift" ? `${h.giftName ?? "Hediye"}` : "yorum";
    const text = new Text({
      text: `${name}  +${Math.round(h.gain).toLocaleString("tr-TR")}  ·  ${what}`,
      style: { fontFamily: FONT, fontSize: 34, fontWeight: "800", fill: 0xffffff },
    });
    text.anchor.set(0.5);
    const w = text.width + 100;
    const bg = new Graphics()
      .roundRect(-w / 2, -25, w, 50, 25)
      .fill({ color: 0x000000, alpha: 0.65 })
      .roundRect(-w / 2, -25, w, 50, 25)
      .stroke({ width: 4, color: TEAM_COLOR[h.team] });
    const dot = new Graphics().circle(-w / 2 + 30, 0, 12).fill({ color: TEAM_COLOR[h.team] });
    text.x = 16;
    view.addChild(bg, dot, text);
    view.x = WIDTH - 16 - w / 2;
    this.addChild(view);
    this.cards.unshift({ view, age: 0 });

    while (this.cards.length > MAX_VISIBLE) {
      const old = this.cards.pop()!;
      this.removeChild(old.view);
      old.view.destroy({ children: true });
    }
  }

  update(dtSec: number): void {
    for (let i = this.cards.length - 1; i >= 0; i--) {
      const card = this.cards[i]!;
      card.age += dtSec;
      if (card.age >= LIFETIME_SEC) {
        this.removeChild(card.view);
        card.view.destroy({ children: true });
        this.cards.splice(i, 1);
      }
    }
    const follow = 1 - Math.exp(-dtSec * 18); // kare hızından bağımsız yumuşak kayma
    this.cards.forEach((card, i) => {
      const targetY = i * ROW_H;
      card.view.y += (targetY - card.view.y) * follow;
      const fadeIn = Math.min(card.age / FADE_SEC, 1);
      const fadeOut = Math.min((LIFETIME_SEC - card.age) / FADE_SEC, 1);
      card.view.alpha = Math.min(fadeIn, fadeOut);
      card.view.scale.set(0.9 + 0.1 * fadeIn);
    });
  }
}
