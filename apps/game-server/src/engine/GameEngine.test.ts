import { describe, expect, it } from "vitest";
import { DEFAULT_CONFIG, INTERMISSION_SEC, type ChatEvent, type GameConfig, type GiftEvent } from "@beyblade/shared";
import { GameEngine } from "./GameEngine.js";
import { detectTeam } from "./teamKeyword.js";

const config: GameConfig = {
  ...DEFAULT_CONFIG,
  baseGain: 1,
  perGiftCap: 500,
  decayPerSecond: 2,
  commentSpeedGain: 1,
  commentCooldownMs: 10_000,
  roundDurationSec: 60,
  autoStartNextRound: true,
};

let seq = 0;
const base = (userId: string) => ({
  id: `e${++seq}`,
  source: "simulator" as const,
  receivedAt: 0,
  userId,
  uniqueId: userId,
  nickname: userId,
});
const chat = (userId: string, text: string): ChatEvent => ({ ...base(userId), type: "chat", text });
const gift = (userId: string, diamondCount: number, count = 1): GiftEvent => ({
  ...base(userId),
  type: "gift",
  giftId: 1,
  giftName: "Test",
  diamondCount,
  count,
});

function running(now = 0): GameEngine {
  const e = new GameEngine();
  e.startRound("r1", now, config);
  return e;
}

describe("detectTeam", () => {
  it.each([
    ["kırmızı", "red"],
    ["KIRMIZI", "red"],
    ["kirmizi takım", "red"],
    ["MAVİ", "blue"],
    ["MAVI", "blue"],
    ["hadi mavi!", "blue"],
  ])("%s → %s", (text, team) => expect(detectTeam(text)).toBe(team));

  it("iki takım birden ya da hiçbiri yoksa null", () => {
    expect(detectTeam("kırmızı mı mavi mi")).toBeNull();
    expect(detectTeam("selam")).toBeNull();
    expect(detectTeam("maviş")).toBeNull();
  });
});

describe("GameEngine", () => {
  it("hediye takımın hızını elmas × adet × taban kadar artırır (F1)", () => {
    const e = running();
    e.handle(chat("u1", "mavi"), 0, config);
    e.handle(gift("u1", 5, 3), 0, config);
    expect(e.state().teams.blue.speed).toBe(1 + 15);
  });

  it("Gül formül yerine sabit +2 verir, yorumdan (+1) fazla", () => {
    const e = running();
    e.handle(chat("u1", "mavi"), 0, config);
    const rose = { ...gift("u1", 1, 3), giftName: "Rose" };
    expect(e.handle(rose, 0, config)?.score.points).toBe(6);
  });

  it("tek hediye üst sınırı aşamaz (G5)", () => {
    const e = running();
    e.handle(chat("u1", "kırmızı"), 0, config);
    const effect = e.handle(gift("u1", 30_000), 0, config);
    expect(effect?.score.points).toBe(500);
  });

  it("takım seçmeyenin hediyesi geride olan takıma gider (G4)", () => {
    const e = running();
    e.handle(chat("u1", "kırmızı"), 0, config);
    e.handle(gift("u1", 10), 0, config);
    const effect = e.handle(gift("u2", 1), 0, config);
    expect(effect?.score.team).toBe("blue");
  });

  it("hızlar eşitse katkıcısı az olan takıma gider (M21)", () => {
    const e = running();
    e.handle(chat("a", "kırmızı"), 0, config);
    e.handle(chat("b", "mavi"), 0, config);
    e.handle(chat("c", "mavi"), 0, config);
    e.handle(gift("a", 2), 0, config);
    e.handle(gift("b", 1), 0, config);
    e.handle(gift("c", 1), 0, config);
    e.handle(gift("a", 1), 0, config);
    // kırmızı 4 (1 katkıcı), mavi 4 (2 katkıcı)
    expect(e.state().teams.red.speed).toBe(e.state().teams.blue.speed);
    expect(e.handle(gift("x", 1), 0, config)?.score.team).toBe("red");
  });

  it("yorum puanı bekleme süresine tabidir (G7, M22)", () => {
    const e = running();
    expect(e.handle(chat("u1", "mavi"), 0, config)?.score.points).toBe(1);
    expect(e.handle(chat("u1", "selam"), 5_000, config)).toBeNull();
    expect(e.handle(chat("u1", "selam"), 10_000, config)?.score.points).toBe(1);
  });

  it("takımı olmayanın yorumu puan vermez", () => {
    const e = running();
    expect(e.handle(chat("u1", "selam"), 0, config)).toBeNull();
  });

  it("hız sabit oranda düşer ve sıfırın altına inmez (G6)", () => {
    const e = running(0);
    e.handle(chat("u1", "mavi"), 0, config);
    e.handle(gift("u1", 9), 0, config); // mavi = 10
    e.tick(2_000, config); // -4
    expect(e.state().teams.blue.speed).toBe(6);
    e.tick(20_000, config);
    expect(e.state().teams.blue.speed).toBe(0);
  });

  it("süre dolunca hızı yüksek olan kazanır (G8)", () => {
    const e = running(0);
    e.handle(chat("u1", "kırmızı"), 0, config);
    e.handle(gift("u1", 400), 0, config);
    const { ended } = e.tick(60_000, config);
    expect(ended?.winner).toBe("red");
    expect(e.state().status).toBe("finished");
  });

  it("eşitlikte berabere biter (K19)", () => {
    const e = running(0);
    expect(e.tick(60_000, config).ended?.winner).toBeNull();
  });

  it("ara bitince yeni tur ister; otomatik kapalıysa istemez (K21, S13b)", () => {
    const e = running(0);
    e.tick(60_000, config);
    expect(e.tick(60_000 + INTERMISSION_SEC * 1000 - 1, config).startNextRound).toBeUndefined();
    expect(e.tick(60_000 + INTERMISSION_SEC * 1000, config).startNextRound).toBe(true);

    const manual = new GameEngine();
    manual.startRound("r1", 0, { ...config, autoStartNextRound: false });
    manual.tick(60_000, { ...config, autoStartNextRound: false });
    expect(manual.state().nextRoundAt).toBeNull();
  });

  it("takım seçimi yeni turda korunur, puanlar sıfırlanır (K20)", () => {
    const e = running(0);
    e.handle(chat("u1", "mavi"), 0, config);
    e.tick(60_000, config);
    e.startRound("r2", 100_000, config);
    expect(e.state().teams.blue.speed).toBe(0);
    expect(e.handle(gift("u1", 1), 100_000, config)?.score.team).toBe("blue");
  });

  it("takım değiştirince eski katkı eski takımda kalır (K24)", () => {
    const e = running();
    e.handle(chat("u1", "kırmızı"), 0, config);
    e.handle(gift("u1", 100), 0, config);
    const switched = e.handle(chat("u1", "mavi"), 20_000, config);
    expect(switched?.score.team).toBe("blue");
    expect(e.state().teams.red.speed).toBe(101);
    expect(e.state().teams.blue.speed).toBe(1);
    const teams = e.snapshot().contributors.map(([, c]) => c.team).sort();
    expect(teams).toEqual(["blue", "red"]);
  });

  it("tur dışında gelen olay puan vermez ama takım seçimini kaydeder", () => {
    const e = new GameEngine();
    expect(e.handle(chat("u1", "mavi"), 0, config)).toBeNull();
    e.startRound("r1", 0, config);
    expect(e.handle(gift("u1", 1), 0, config)?.score.team).toBe("blue");
  });

  it("snapshot'tan geri yüklenince aynı durumdan devam eder (M20)", () => {
    const e = running(0);
    e.handle(chat("u1", "kırmızı"), 0, config);
    e.handle(gift("u1", 50), 0, config);
    const restored = new GameEngine(JSON.parse(JSON.stringify(e.snapshot())));
    expect(restored.state()).toEqual(e.state());
    expect(restored.handle(gift("u1", 1), 0, config)?.score.team).toBe("red");
  });
});
