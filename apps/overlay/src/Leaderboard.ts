import type { LeaderboardEntry } from "@beyblade/shared";
import { compact, truncate } from "./format.js";
import { RIGHT_BOX_X } from "./layout.js";
import { SideBox } from "./SideBox.js";
import { TEAM_COLOR } from "./theme.js";

/** K22 + Y1: turun ilk 5 katkısı, sağ üst köşede küçük kutuda. */
export class Leaderboard extends SideBox {
  constructor() {
    super(RIGHT_BOX_X, "EN ÇOK KATKI");
  }

  update(entries: LeaderboardEntry[]): void {
    this.footer.text = entries.length === 0 ? "Henüz katkı yok" : "";
    this.rows.forEach((row, i) => {
      const e = i < 5 ? entries[i] : undefined; // K22: ilk 5
      row.left.visible = row.right.visible = row.dot.visible = Boolean(e);
      if (!e) return;
      row.dot.clear().circle(0, 0, 9).fill({ color: TEAM_COLOR[e.team] });
      row.left.text = truncate(e.nickname, 9);
      row.right.text = compact(e.points);
    });
  }
}
