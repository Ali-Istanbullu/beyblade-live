import { Container, Graphics, Text } from "pixi.js";
import { CENTER_W, TICKER_H, TICKER_Y } from "./layout.js";
import { FONT, WIDTH } from "./theme.js";

const SPEED = 140; // piksel/sn

/** D1: üst ortada sürekli kayan duyuru şeridi; yeni ticker gelene kadar son mesaj kayar. */
export class Ticker extends Container {
  private readonly text = new Text({
    text: "",
    style: { fontFamily: FONT, fontSize: 30, fontWeight: "800", fill: 0xffe066 },
  });
  private offset = 0;

  constructor() {
    super();
    const left = (WIDTH - CENTER_W) / 2;
    this.position.set(left, TICKER_Y);
    const bg = new Graphics().roundRect(0, 0, CENTER_W, TICKER_H, 12).fill({ color: 0x000000, alpha: 0.6 });
    const mask = new Graphics().roundRect(0, 0, CENTER_W, TICKER_H, 12).fill(0xffffff);
    this.text.anchor.set(0, 0.5);
    this.text.y = TICKER_H / 2;
    this.text.mask = mask;
    this.addChild(bg, mask, this.text);
    this.visible = false;
  }

  show(message: string): void {
    this.text.text = message;
    this.offset = 0;
    this.visible = true;
  }

  update(dt: number): void {
    if (!this.visible) return;
    // Sağdan girer, soldan tamamen çıkınca yeniden sağdan başlar.
    const loop = CENTER_W + this.text.width;
    this.offset = (this.offset + SPEED * dt) % loop;
    this.text.x = CENTER_W - this.offset;
  }
}
