import { Container, Graphics, Text } from "pixi.js";
import { giftUnitGain, REAL_GIFTS, type GameConfig, type GameState } from "@beyblade/shared";
import { FONT, TEAM_COLOR, WIDTH } from "./theme.js";

const EXAMPLE_SEC = 4;

/**
 * D3: kimse katkı vermiyorken arenanın ortasında çağrı yazısı ve sırayla dönen örnekler.
 * Örnekler hızı değiştirmez, topaçlara dokunmaz; kartın üstünde açıkça "ÖRNEK" yazar.
 */
export class IdlePrompt extends Container {
  private readonly call = new Container();
  private readonly example = new Container();
  private readonly exampleText = new Text({
    text: "",
    style: { fontFamily: FONT, fontSize: 38, fontWeight: "800", fill: 0xffffff },
  });
  private readonly ghost = new Text({
    text: "",
    style: { fontFamily: FONT, fontSize: 44, fontWeight: "900", fill: 0xc9cfe8 },
  });
  private t = 0;
  private index = -1;

  constructor() {
    super();
    const line1 = label("SOHBETE YAZ", 46, 0xffffff);
    const red = label("KIRMIZI", 84, TEAM_COLOR.red);
    const or = label(" ya da ", 46, 0xffffff);
    const blue = label("MAVİ", 84, TEAM_COLOR.blue);
    line1.anchor.set(0.5, 1);
    line1.position.set(WIDTH / 2, -10);
    const rowW = red.width + or.width + blue.width;
    let x = WIDTH / 2 - rowW / 2;
    for (const t of [red, or, blue]) {
      t.anchor.set(0, 0.5);
      t.position.set(x, 50);
      x += t.width;
    }
    this.call.addChild(line1, red, or, blue);

    const cardW = 640;
    const card = new Graphics()
      .roundRect(WIDTH / 2 - cardW / 2, 0, cardW, 96, 24).fill({ color: 0x000000, alpha: 0.55 })
      .roundRect(WIDTH / 2 - cardW / 2, 0, cardW, 96, 24).stroke({ width: 3, color: 0x8f9bff, alpha: 0.8 });
    const tag = label("ÖRNEK", 24, 0x8f9bff);
    tag.position.set(WIDTH / 2 - cardW / 2 + 22, 10);
    this.exampleText.anchor.set(0.5);
    this.exampleText.position.set(WIDTH / 2 - 40, 56);
    this.ghost.anchor.set(0.5);
    this.ghost.position.set(WIDTH / 2 + cardW / 2 - 90, 56);
    this.example.addChild(card, tag, this.exampleText, this.ghost);
    this.example.y = 170;
    this.addChild(this.call, this.example);
  }

  update(state: GameState, config: GameConfig | null, dt: number): void {
    const hasSpeed = state.teams.red.speed > 0 || state.teams.blue.speed > 0;
    const show = state.status !== "finished" && !(state.status === "running" && hasSpeed);
    this.visible = show;
    if (!show) {
      this.t = 0;
      return;
    }

    this.t += dt;
    this.call.alpha = 0.8 + 0.2 * Math.sin(this.t * 4);

    const slot = Math.floor(this.t / EXAMPLE_SEC);
    if (slot !== this.index) {
      this.index = slot;
      const items = examples(config);
      const item = items[slot % items.length]!;
      this.exampleText.text = item.text;
      this.ghost.text = item.gain;
    }
    // Hayalet "+N" kart içinde yükselip söner; gerçek katkı animasyonuna benzemesin diye soluk renkte.
    const phase = (this.t % EXAMPLE_SEC) / EXAMPLE_SEC;
    this.ghost.y = 56 - phase * 30;
    this.ghost.alpha = phase < 0.8 ? 1 - phase : 0;
  }
}

function label(text: string, fontSize: number, fill: number): Text {
  return new Text({
    text,
    style: { fontFamily: FONT, fontSize, fontWeight: "900", fill, stroke: { color: 0x000000, width: Math.round(fontSize / 9) } },
  });
}

function examples(config: GameConfig | null): { text: string; gain: string }[] {
  const items = [{ text: "Yorum yaz", gain: `+${config?.commentSpeedGain ?? 1}` }];
  for (const g of REAL_GIFTS) {
    const gain = config ? Math.min(giftUnitGain(config, g.giftName, g.diamondCount), config.perGiftCap) : null;
    items.push({ text: `${g.label} gönder`, gain: gain === null ? "" : `+${gain.toLocaleString("tr-TR")}` });
  }
  return items;
}
