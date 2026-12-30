import { describe, expect, it } from "vitest";
import { catfishingGame } from "./index.js";

describe("catfishingGame parser", () => {
  it("parses a standard Catfishing share for current puzzle date", () => {
    const sample = `catfishing.net
#878 - 7.5/10
🐈🐟🐈🥚🐈
🐈🐈🐟🐈🐈`;

    const parsed = catfishingGame.parse(sample);
    expect(parsed).not.toBeNull();
    expect(parsed?.gameSlug).toBe("catfishing");
    expect(parsed?.puzzleNumber).toBe(878);
    expect(parsed?.puzzleDate).toBe("2026-11-18");
    expect(parsed?.score).toBe(7.5);
    expect(parsed?.maxScore).toBe(10);
    expect(parsed?.won).toBe(true);
    expect(parsed?.summaryLabel).toBe("7.5/10");
    expect(parsed?.metadata).toEqual({ points: 7.5 });
    expect(parsed?.notation).toBe("7.5:CFCEC/CCFCC");
    expect(parsed?.grid).toEqual(["🐈🐟🐈🥚🐈", "🐈🐈🐟🐈🐈"]);

    const decoded = catfishingGame.decodeNotation(parsed!.notation);
    expect(decoded).toEqual({
      summaryLabel: "7.5/10",
      grid: ["🐈🐟🐈🥚🐈", "🐈🐈🐟🐈🐈"],
      metadata: { points: 7.5 },
    });
  });

  it("parses a whole-number score with a single-line 10-emoji row", () => {
    const sample = `catfishing.net #878 - 8/10
🐈🐈🐟🐈🐈🐈🐟🐈🐈🐈`;

    const parsed = catfishingGame.parse(sample);
    expect(parsed).not.toBeNull();
    expect(parsed?.puzzleNumber).toBe(878);
    expect(parsed?.score).toBe(8);
    expect(parsed?.summaryLabel).toBe("8/10");
    expect(parsed?.grid).toEqual(["🐈🐈🐟🐈🐈", "🐈🐟🐈🐈🐈"]);
    expect(parsed?.notation).toBe("8:CCFCC/CFCCC");
  });

  it("returns null for unrelated text or malformed notations", () => {
    expect(catfishingGame.parse("Wordle 1,245 3/6\n\n🟩🟩🟩🟩🟩")).toBeNull();
    expect(catfishingGame.parse("catfishing.net\n#878 - 7.5/10\n🐈🐟")).toBeNull();
    expect(catfishingGame.decodeNotation("12:CFCEC/CCFCC")).toBeNull();
    expect(catfishingGame.decodeNotation("7.5:CFCEC/CCFCC", 2)).toBeNull();
  });
});
