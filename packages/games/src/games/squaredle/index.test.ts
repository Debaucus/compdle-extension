import { describe, expect, it } from "vitest";
import { squaredleGame } from "./index.js";

describe("squaredleGame parser", () => {
  it("parses a standard winning Squaredle share for current puzzle date", () => {
    const sample = `Squaredle #1748 35/35 (+6 bonus)
In 4:12 (94% accuracy)
https://squaredle.app`;

    const parsed = squaredleGame.parse(sample);
    expect(parsed).not.toBeNull();
    expect(parsed?.gameSlug).toBe("squaredle");
    expect(parsed?.puzzleNumber).toBe(1748);
    expect(parsed?.puzzleDate).toBe("2026-11-18");
    expect(parsed?.score).toBe(252);
    expect(parsed?.maxScore).toBe(3600);
    expect(parsed?.won).toBe(true);
    expect(parsed?.summaryLabel).toBe("4:12 (35/35 +6)");
    expect(parsed?.metadata).toEqual({
      seconds: 252,
      foundWords: 35,
      totalWords: 35,
      bonusWords: 6,
      accuracy: 94,
    });
    expect(parsed?.notation).toBe("t252:w35/35b6a94");
    expect(parsed?.grid).toEqual([
      "🔤 35/35 (+6 bonus)",
      "⏱️ 4:12 (94% accuracy)",
    ]);

    const decoded = squaredleGame.decodeNotation(parsed!.notation);
    expect(decoded).toEqual({
      summaryLabel: "4:12 (35/35 +6)",
      grid: ["🔤 35/35 (+6 bonus)", "⏱️ 4:12 (94% accuracy)"],
      metadata: parsed?.metadata,
    });
  });

  it("parses a time-only Squaredle share", () => {
    const sample = `Squaredle #1748
In 2:05`;

    const parsed = squaredleGame.parse(sample);
    expect(parsed).not.toBeNull();
    expect(parsed?.puzzleNumber).toBe(1748);
    expect(parsed?.puzzleDate).toBe("2026-11-18");
    expect(parsed?.score).toBe(125);
    expect(parsed?.summaryLabel).toBe("2:05");
    expect(parsed?.grid).toEqual([]);
    expect(parsed?.notation).toBe("t125");
  });

  it("returns null for unrelated text or malformed notations", () => {
    expect(squaredleGame.parse("Wordle 1,245 3/6\n\n🟩🟩🟩🟩🟩")).toBeNull();
    expect(squaredleGame.parse("Squaredle #1748")).toBeNull();
    expect(squaredleGame.decodeNotation("t252:w35/35b6a150")).toBeNull();
    expect(squaredleGame.decodeNotation("t252", 2)).toBeNull();
  });
});
