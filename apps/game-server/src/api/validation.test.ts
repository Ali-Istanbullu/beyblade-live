import { describe, expect, it } from "vitest";
import { DEFAULT_PRESENTATION, ANNOUNCEMENT_MAX_LEN } from "@beyblade/shared";
import { validateAnnouncement, validatePresentation } from "./validation.js";

describe("validateAnnouncement", () => {
  it("geçerli duyuruyu kabul eder", () => {
    expect(validateAnnouncement({ text: "Selam", style: "banner" })).toBeNull();
  });
  it("boş, çok uzun ya da bilinmeyen biçimi reddeder", () => {
    expect(validateAnnouncement({ text: "   ", style: "ticker" })).not.toBeNull();
    expect(validateAnnouncement({ text: "a".repeat(ANNOUNCEMENT_MAX_LEN + 1), style: "ticker" })).not.toBeNull();
    expect(validateAnnouncement({ text: "Selam", style: "popup" })).not.toBeNull();
  });
});

describe("validatePresentation", () => {
  it("varsayılan ayarları kabul eder", () => {
    expect(validatePresentation(DEFAULT_PRESENTATION)).toBeNull();
  });
  it("çok kısa döngüyü ve aralık dışı ses düzeyini reddeder", () => {
    expect(validatePresentation({ ...DEFAULT_PRESENTATION, rotateSec: 3 })).not.toBeNull();
    expect(validatePresentation({ ...DEFAULT_PRESENTATION, music: { enabled: true, volume: 150 } })).not.toBeNull();
  });
  it("hatalı duyurunun sırasını söyler", () => {
    expect(validatePresentation({ ...DEFAULT_PRESENTATION, messages: [{ text: "", style: "ticker" }] })).toMatch(/^1\./);
  });
});
