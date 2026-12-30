import { describe, expect, it } from "vitest";
import { cluesbysamGame } from "./index.js";

describe("cluesbysamGame parser", () => {
  it("parses a daily Clues by Sam share with less than 8 minutes", () => {
    const sample = `I solved the daily #CluesBySam, Nov 18th 2026 (Medium), in less than 8 minutes
🟩🟩🟩🟩
🟩🟩🟩🟩
🟩🟩🟩🟩
🟠🟩🟨🟩
🟠🟩🟩🟩
https://cluesbysam.com/`;

    const parsed = cluesbysamGame.parse(sample);
    expect(parsed).not.toBeNull();
    expect(parsed?.gameSlug).toBe("cluesbysam");
    expect(parsed?.puzzleDate).toBe("2026-11-18");
    expect(parsed?.score).toBe(480);
    expect(parsed?.won).toBe(true);
    expect(parsed?.summaryLabel).toBe("<8 min");
    expect(parsed?.grid).toEqual([
      "🟩🟩🟩🟩",
      "🟩🟩🟩🟩",
      "🟩🟩🟩🟩",
      "🟠🟩🟨🟩",
      "🟠🟩🟩🟩",
    ]);
    expect(parsed?.notation).toBe("l8@Medium:GGGG/GGGG/GGGG/oGYG/oGGG");

    const decoded = cluesbysamGame.decodeNotation(parsed!.notation);
    expect(decoded).toEqual({
      summaryLabel: "<8 min",
      grid: [
        "🟩🟩🟩🟩",
        "🟩🟩🟩🟩",
        "🟩🟩🟩🟩",
        "🟠🟩🟨🟩",
        "🟠🟩🟩🟩",
      ],
      metadata: {
        seconds: 480,
        lessThanMinutes: 8,
        difficulty: "Medium",
      },
    });
  });

  it("parses a daily Clues by Sam share with yellow circles and 16 minutes", () => {
    const sample = `I solved the daily #CluesBySam, Nov 18th 2026 (Medium), in less than 16 minutes
🟩🟩🟩🟩
🟩🟩🟩🟩
🟩🟩🟩🟩
🟨🟡🟠🟩
🟨🟨🟩🟩
https://cluesbysam.com/`;

    const parsed = cluesbysamGame.parse(sample);
    expect(parsed).not.toBeNull();
    expect(parsed?.puzzleDate).toBe("2026-11-18");
    expect(parsed?.score).toBe(960);
    expect(parsed?.summaryLabel).toBe("<16 min");
    expect(parsed?.notation).toBe("l16@Medium:GGGG/GGGG/GGGG/YyoG/YYGG");

    const decoded = cluesbysamGame.decodeNotation(parsed!.notation);
    expect(decoded?.summaryLabel).toBe("<16 min");
    expect(decoded?.grid).toEqual([
      "🟩🟩🟩🟩",
      "🟩🟩🟩🟩",
      "🟩🟩🟩🟩",
      "🟨🟡🟠🟩",
      "🟨🟨🟩🟩",
    ]);
  });

  it("rejects non-CluesBySam shares and invalid notations", () => {
    expect(cluesbysamGame.parse("Wordle 1,245 3/6\n\n🟩🟩🟩🟩🟩")).toBeNull();
    expect(cluesbysamGame.parse("I solved the daily #CluesBySam, Nov 18th 2026")).toBeNull();
    expect(cluesbysamGame.decodeNotation("INVALID")).toBeNull();
    expect(cluesbysamGame.decodeNotation("l8@Medium:GGGG", 2)).toBeNull();
  });
});
