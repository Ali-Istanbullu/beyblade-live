import { Application, Container, Text } from "pixi.js";
import type { GameConfig, GameState, LeaderboardEntry, Team } from "@beyblade/shared";
import { AnnouncementBanner } from "./AnnouncementBanner.js";
import { ARENA_R, ARENA_Y, Background } from "./Background.js";
import { connect } from "./connection.js";
import { FloatingTexts } from "./FloatingTexts.js";
import { GiftTable } from "./GiftTable.js";
import { Header } from "./Header.js";
import { Highlights } from "./Highlights.js";
import { IdlePrompt } from "./IdlePrompt.js";
import { HIGHLIGHTS_Y } from "./layout.js";
import { Leaderboard } from "./Leaderboard.js";
import { levelOf, palette } from "./levels.js";
import { Music } from "./Music.js";
import { Particles } from "./Particles.js";
import { ArenaPhysics } from "./physics.js";
import { ResultBanner } from "./ResultBanner.js";
import { SpeedBars } from "./SpeedBars.js";
import { Spinner } from "./Spinner.js";
import { FONT, HEIGHT, WIDTH } from "./theme.js";
import { Ticker } from "./Ticker.js";

const TEAMS = ["red", "blue"] as const;

const app = new Application();
await app.init({ width: WIDTH, height: HEIGHT, background: 0x0d0f1a, antialias: true });
document.body.appendChild(app.canvas);

const music = new Music();

// D5: tek dokunuş yalnızca müziği açar (tarayıcı dokunuşsuz ses çaldırmaz).
// Çift dokunuş tam ekranı açar/kapatır; isteğe bağlı, çünkü TikTok çökmeleri tam ekranla aynı anda görüldü.
const DOUBLE_TAP_MS = 350;
let lastTap = 0;
document.addEventListener("pointerdown", () => {
  music.unlock();
  const now = Date.now();
  if (now - lastTap < DOUBLE_TAP_MS) {
    lastTap = 0;
    if (document.fullscreenElement) void document.exitFullscreen().catch(() => {});
    else void document.documentElement.requestFullscreen?.().catch(() => {});
    return;
  }
  lastTap = now;
});

const header = new Header();
const spinners: Record<Team, Spinner> = { red: new Spinner("red"), blue: new Spinner("blue") };
const physics = new ArenaPhysics(WIDTH / 2, ARENA_Y, ARENA_R);

// Dünya katmanı: topaçlar, çarpışma parçacıkları ve seviye yazıları. Sarsıntıda hep birlikte titrer.
const world = new Container();
const worldFx = new Particles();
const floating = new FloatingTexts();
world.addChild(spinners.red, spinners.blue, worldFx, floating);

const highlights = new Highlights();
// Y1: bildirimler arenanın altında, sağa yaslı (TikTok yorumları soldan akar).
highlights.y = HIGHLIGHTS_Y;

const banner = new ResultBanner();
banner.y = ARENA_Y - 230; // final animasyonu görünsün diye arenanın üst kısmında

const bars = new SpeedBars();
const strip = new Ticker();

const idle = new IdlePrompt();
idle.y = ARENA_Y - 40;

const announcement = new AnnouncementBanner();
announcement.y = ARENA_Y + 330; // örnek kartının altında, arenanın alt kenarının üstünde

const leaderboard = new Leaderboard();
const giftTable = new GiftTable();

const offline = new Text({
  text: "Sunucuya bağlanılamıyor…",
  style: { fontFamily: FONT, fontSize: 36, fontWeight: "700", fill: 0xff5c5c },
});
offline.anchor.set(0.5, 0);
offline.position.set(WIDTH / 2, 8);

app.stage.addChild(
  new Background(), header, bars, strip, giftTable, leaderboard, world, idle, highlights, banner, announcement, music.hint, offline,
);

for (const team of TEAMS) {
  spinners[team].onLevelUp = (level) => {
    const b = physics.bodies[team];
    const color = palette(team, level).main;
    floating.spawn(`SEVİYE ${level}!`, b.x, b.y - spinners[team].radius - 40, color);
    worldFx.burst(b.x, b.y, 40, [color, 0xffffff, 0xffe066], 900);
  };
}

let state: GameState = {
  roundId: null,
  status: "idle",
  endsAt: null,
  nextRoundAt: null,
  teams: { red: { speed: 0 }, blue: { speed: 0 } },
};
let entries: LeaderboardEntry[] = [];
let config: GameConfig | null = null;
let finaleFor: string | null = null;
let currentRound: string | null = null;
let nextRandomCharge = 3;
let screenShake = 0;

const socket = connect();
socket.on("connect", () => (offline.visible = false));
socket.on("disconnect", () => (offline.visible = true));
socket.on("state", (s) => (state = s));
socket.on("leaderboard", (e) => (entries = e));
socket.on("config", (c) => (config = c));
socket.on("presentation", (p) => {
  music.apply(p.music);
  // Şerit boş kalmasın: döngünün ilk turunu beklemeden listedeki ilk kayan mesajla başla.
  const first = p.messages.find((m) => m.style === "ticker");
  if (first && !strip.visible) strip.show(first.text);
});
socket.on("announce", (a) => (a.style === "ticker" ? strip.show(a.text) : announcement.show(a.text)));
socket.on("highlight", (h) => {
  highlights.push(h);
  // V3: hediye gelince o takım hücum eder; büyük hediye, sert hücum.
  if (h.kind === "gift" && state.status === "running") physics.charge(h.team, Math.log10(h.gain + 1) / 3);
});
socket.on("roundEnded", (r) => {
  banner.show(r);
  beginFinale(r.roundId, r.winner);
});

function beginFinale(roundId: string, winner: Team | null): void {
  if (finaleFor === roundId) return;
  finaleFor = roundId;
  physics.startFinale(winner);
}

app.ticker.add((ticker) => {
  const dt = ticker.deltaMS / 1000;
  const now = Date.now();
  const speeds = { red: state.teams.red.speed, blue: state.teams.blue.speed };
  const levels = { red: levelOf(speeds.red), blue: levelOf(speeds.blue) };

  // Yeni tur: topaçları arenaya geri koy.
  if (state.status === "running" && state.roundId !== currentRound) {
    currentRound = state.roundId;
    finaleFor = null;
    physics.reset();
    for (const t of TEAMS) {
      spinners[t].spinFactor = 1;
      spinners[t].tilt = 0;
      spinners[t].alpha = 1;
    }
  }
  // Overlay tur bittikten sonra açıldıysa roundEnded'i kaçırmıştır; sonucu durumdan çıkar.
  if (state.status === "finished" && state.roundId && finaleFor !== state.roundId) {
    beginFinale(state.roundId, speeds.red === speeds.blue ? null : speeds.red > speeds.blue ? "red" : "blue");
  }

  // V3: birkaç saniyede bir, hızlı olan rakibine hücum eder.
  if (state.status === "running") {
    nextRandomCharge -= dt;
    if (nextRandomCharge <= 0) {
      nextRandomCharge = 2.5 + Math.random() * 3;
      const attacker: Team = speeds.red === speeds.blue ? (Math.random() < 0.5 ? "red" : "blue") : speeds.red > speeds.blue ? "red" : "blue";
      physics.charge(attacker, 0.35 + Math.min((levels[attacker] / 10) * 0.65, 0.65));
    }
  }

  for (const t of TEAMS) physics.bodies[t].r = spinners[t].radius;
  const events = physics.step(dt, speeds, levels);
  for (const e of events) {
    for (const hit of e.hits) spinners[hit.team].shake(hit.amount);
    const strong = e.strength > 900;
    worldFx.burst(e.x, e.y, strong ? 36 : 14, e.kind === "collision" ? [0xffffff, 0xffe066, 0xff8a00] : [0x8f9bff, 0xffffff], strong ? 900 : 500);
    if (strong) screenShake = Math.min(screenShake + e.strength / 120, 18);
  }

  // V4 / G19: final görünüşü.
  const finale = physics.inFinale ? (state.status === "finished" ? state : null) : null;
  for (const t of TEAMS) {
    const sp = spinners[t];
    const body = physics.bodies[t];
    sp.position.set(body.x, body.y);
    if (finale) {
      const speedsEqual = speeds.red === speeds.blue;
      const isLoser = !speedsEqual && speeds[t] < speeds[t === "red" ? "blue" : "red"];
      if (speedsEqual) {
        // Berabere: ikisi de yavaşlayıp devrilir.
        sp.spinFactor = Math.max(sp.spinFactor - dt * 0.35, 0);
        sp.tilt = Math.min(sp.tilt + (sp.spinFactor < 0.3 ? dt * 0.8 : 0), 1);
      } else if (isLoser) {
        sp.spinFactor = Math.max(sp.spinFactor - dt * 0.6, 0.15);
        if (body.out) sp.alpha = Math.max(sp.alpha - dt * 0.8, 0);
      }
    }
    sp.setSpeed(speeds[t]);
    sp.update(dt);
  }

  screenShake = Math.max(screenShake - dt * 40, 0);
  world.position.set((Math.random() - 0.5) * screenShake, (Math.random() - 0.5) * screenShake);

  worldFx.update(dt);
  floating.update(dt);
  header.update(state, now);
  bars.update(state, dt);
  leaderboard.update(entries);
  giftTable.update(config);
  highlights.update(dt);
  banner.update(state, now);
  strip.update(dt);
  idle.update(state, config, dt);
  announcement.update(now);
});
