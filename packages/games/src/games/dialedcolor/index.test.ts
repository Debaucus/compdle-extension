import { describe, expect, it } from "vitest";
import { dialedcolorGame } from "./index.js";

describe("dialedcolor parser", () => {
  it("parses standard Dialed Color daily share text with streak line", () => {
    const sample = [
      "Color Daily — Nov 18",
      "Day 7",
      "42.30/50 🟩🟨🟩🟧🟩",
      "https://dialed.gg/color?d=1&s=42.30",
    ].join("\n");

    const parsed = dialedcolorGame.parse(sample, { fallbackDate: "2026-12-23" });
    expect(parsed).not.toBeNull();
    expect(parsed?.puzzleDate).toBe("2026-11-18");
    expect(parsed?.score).toBe(42.3);
    expect(parsed?.maxScore).toBe(50);
    expect(parsed?.won).toBe(true);
    expect(parsed?.summaryLabel).toBe("42.30/50");
    expect(parsed?.grid).toEqual(["🟩🟨🟩🟧🟩"]);
    expect(parsed?.notation).toBe("dc4230/50:GYGOG");

    const decoded = dialedcolorGame.decodeNotation(parsed!.notation);
    expect(decoded?.summaryLabel).toBe("42.30/50");
    expect(decoded?.grid).toEqual(["🟩🟨🟩🟧🟩"]);
  });

  it("rolls month/day backward when date is after reference date", () => {
    const sample = [
      "Color Daily — Dec 29",
      "38.15/50 🟨🟨🟧🟩🟥",
      "https://dialed.gg/color?d=1&s=38.15",
    ].join("\n");

    const parsed = dialedcolorGame.parse(sample, { fallbackDate: "2026-12-23" });
    expect(parsed?.puzzleDate).toBe("2025-12-29");
  });

  it("rejects Color2 Daily share text", () => {
    const sample = [
      "Color2 Daily — Nov 18",
      "41.80/50 🟩🟨🟩🟧🟥",
      "https://dialed.gg/color2?d=1&s=41.80",
    ].join("\n");
    expect(dialedcolorGame.parse(sample)).toBeNull();
  });
});
