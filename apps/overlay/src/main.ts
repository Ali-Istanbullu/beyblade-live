import { Application, Text } from "pixi.js";
import type { GameState, LeaderboardEntry } from "@beyblade/shared";
import { ARENA_R, ARENA_Y, Background } from "./Background.js";
import { connect } from "./connection.js";
import { Header } from "./Header.js";
import { Highlights } from "./Highlights.js";
import { Leaderboard } from "./Leaderboard.js";
import { ResultBanner } from "./ResultBanner.js";
import { SpeedBars } from "./SpeedBars.js";
import { Spinner } from "./Spinner.js";
import { FONT, HEIGHT, WIDTH } from "./theme.js";

const app = new Application();
await app.init({ width: WIDTH, height: HEIGHT, background: 0x0d0f1a, antialias: true });
document.body.appendChild(app.canvas);

const header = new Header();
const red = new Spinner("red");
const blue = new Spinner("blue");
const SPINNER_Y = ARENA_Y - 90;
red.position.set(WIDTH / 2 - ARENA_R / 2, SPINNER_Y);
blue.position.set(WIDTH / 2 + ARENA_R / 2, SPINNER_Y);

const highlights = new Highlights();
highlights.y = ARENA_Y + 190; // arenanın alt yarısı, topaçların altında

const banner = new ResultBanner();
banner.y = ARENA_Y;

const bars = new SpeedBars();
bars.y = ARENA_Y + ARENA_R + 40;

const leaderboard = new Leaderboard();
leaderboard.y = 1500;

const offline = new Text({
  text: "Sunucuya bağlanılamıyor…",
  style: { fontFamily: FONT, fontSize: 36, fontWeight: "700", fill: 0xff5c5c },
});
offline.anchor.set(0.5, 1);
offline.position.set(WIDTH / 2, HEIGHT - 20);

app.stage.addChild(new Background(), header, red, blue, bars, leaderboard, highlights, banner, offline);

let state: GameState = {
  roundId: null,
  status: "idle",
  endsAt: null,
  nextRoundAt: null,
  teams: { red: { speed: 0 }, blue: { speed: 0 } },
};
let entries: LeaderboardEntry[] = [];

const socket = connect();
socket.on("connect", () => (offline.visible = false));
socket.on("disconnect", () => (offline.visible = true));
socket.on("state", (s) => (state = s));
socket.on("leaderboard", (e) => (entries = e));
socket.on("highlight", (h) => highlights.push(h));
socket.on("roundEnded", (r) => banner.show(r));

app.ticker.add((ticker) => {
  const dt = ticker.deltaMS / 1000;
  const now = Date.now();
  red.setSpeed(state.teams.red.speed);
  blue.setSpeed(state.teams.blue.speed);
  red.update(dt);
  blue.update(dt);
  header.update(state, now);
  bars.update(state, dt);
  leaderboard.update(entries);
  highlights.update(dt);
  banner.update(state, now);
});
