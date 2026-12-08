import { describe, expect, it } from "vitest";
import { GiftStreakTracker } from "./GiftStreakTracker.js";

describe("GiftStreakTracker", () => {
  it("seri olmayan hediyede adedi aynen döndürür", () => {
    const t = new GiftStreakTracker();
    expect(t.delta("u1:5655", 1, false, false)).toBe(1);
  });

  it("seride yalnızca artan farkı döndürür, bitişte çift saymaz", () => {
    const t = new GiftStreakTracker();
    expect(t.delta("u1:5655", 1, true, false)).toBe(1);
    expect(t.delta("u1:5655", 3, true, false)).toBe(2);
    expect(t.delta("u1:5655", 3, true, true)).toBe(0);
    expect(t.openStreaks).toBe(0);
  });

  it("tek atılan seri hediyesi iki olay gelse de 1 sayılır", () => {
    const t = new GiftStreakTracker();
    expect(t.delta("u1:5655", 1, true, false)).toBe(1);
    expect(t.delta("u1:5655", 1, true, true)).toBe(0);
  });

  it("bitiş olayı önce gelmiş adımları kaçırdıysa farkı yine sayar", () => {
    const t = new GiftStreakTracker();
    expect(t.delta("u1:5655", 2, true, false)).toBe(2);
    expect(t.delta("u1:5655", 5, true, true)).toBe(3);
  });

  it("farklı kullanıcıların serilerini ayrı tutar", () => {
    const t = new GiftStreakTracker();
    expect(t.delta("u1:5655", 2, true, false)).toBe(2);
    expect(t.delta("u2:5655", 1, true, false)).toBe(1);
  });
});
