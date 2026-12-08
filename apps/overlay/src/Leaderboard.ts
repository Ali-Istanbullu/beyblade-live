import { Container, Graphics, Text } from "pixi.js";
import { LEADERBOARD_SIZE, type LeaderboardEntry } from "@beyblade/shared";
import { FONT, TEAM_COLOR, WIDTH } from "./theme.js";

const PANEL_W = 960;
const ROW_H = 60;
const MAX_NAME = 16;

/** K22: turun ilk 5 katkıcısı. */
export class Leaderboard extends Container {
  private readonly rows: { dot: Graphics; rank: Text; name: Text; points: Text }[] = [];
  private readonly empty: Text;

  constructor() {
    super();
    const left = (WIDTH - PANEL_W) / 2;
    const panel = new Graphics()
      .roundRect(left, 0, PANEL_W, 96 + ROW_H * LEADERBOARD_SIZE, 28)
      .fill({ color: 0x000000, alpha: 0.35 });
    const title = new Text({
      text: "EN ÇOK KATKI",
      style: { fontFamily: FONT, fontSize: 40, fontWeight: "900", fill: 0xffe066, letterSpacing: 3 },
    });
    title.anchor.set(0.5, 0);
    title.position.set(WIDTH / 2, 22);
    this.addChild(panel, title);

    this.empty = new Text({
      text: "Henüz katkı yok",
      style: { fontFamily: FONT, fontSize: 36, fill: 0x8c93b0 },
    });
    this.empty.anchor.set(0.5, 0);
    this.empty.position.set(WIDTH / 2, 120);
    this.addChild(this.empty);

    for (let i = 0; i < LEADERBOARD_SIZE; i++) {
      const y = 96 + i * ROW_H;
      const rank = new Text({ text: "", style: { fontFamily: FONT, fontSize: 40, fontWeight: "900", fill: 0xffffff } });
      rank.position.set(left + 32, y);
      const dot = new Graphics();
      dot.position.set(left + 112, y + 26);
      const name = new Text({ text: "", style: { fontFamily: FONT, fontSize: 40, fontWeight: "700", fill: 0xffffff } });
      name.position.set(left + 146, y);
      const points = new Text({ text: "", style: { fontFamily: FONT, fontSize: 40, fontWeight: "900", fill: 0xffe066 } });
      points.anchor.set(1, 0);
      points.position.set(left + PANEL_W - 32, y);
      this.addChild(rank, dot, name, points);
      this.rows.push({ rank, dot, name, points });
    }
  }

  update(entries: LeaderboardEntry[]): void {
    this.empty.visible = entries.length === 0;
    this.rows.forEach((row, i) => {
      const e = entries[i];
      const visible = Boolean(e);
      row.rank.visible = row.dot.visible = row.name.visible = row.points.visible = visible;
      if (!e) return;
      row.rank.text = `${i + 1}.`;
      row.dot.clear().circle(0, 0, 14).fill({ color: TEAM_COLOR[e.team] });
      row.name.text = truncate(e.nickname, MAX_NAME);
      row.points.text = Math.round(e.points).toLocaleString("tr-TR");
    });
  }
}

function truncate(text: string, max: number): string {
  const chars = [...text];
  return chars.length > max ? `${chars.slice(0, max - 1).join("")}…` : text;
}
