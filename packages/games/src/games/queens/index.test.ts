import { describe, expect, it } from "vitest";
import { queensGame } from "./index.js";

describe("queensGame parser", () => {
  it("parses a standard LinkedIn Queens share for current puzzle date", () => {
    const sample = `Queens #932 | 0:34 👑
https://lnkd.in/queens`;

    const parsed = queensGame.parse(sample);
    expect(parsed).not.toBeNull();
    expect(parsed?.gameSlug).toBe("queens");
    expect(parsed?.puzzleNumber).toBe(932);
    expect(parsed?.puzzleDate).toBe("2026-11-18");
    expect(parsed?.score).toBe(34);
    expect(parsed?.maxScore).toBe(600);
    expect(parsed?.won).toBe(true);
    expect(parsed?.summaryLabel).toBe("0:34");
    expect(parsed?.grid).toEqual([]);
    expect(parsed?.metadata).toEqual({ seconds: 34 });
    expect(parsed?.notation).toBe("t34");

    const decoded = queensGame.decodeNotation(parsed!.notation);
    expect(decoded).toEqual({
      summaryLabel: "0:34",
      grid: [],
      metadata: { seconds: 34 },
    });
  });

  it("parses a conversational Queens share", () => {
    const sample = "I solved Queens #932 in 1:15! 👑";

    const parsed = queensGame.parse(sample);
    expect(parsed).not.toBeNull();
    expect(parsed?.puzzleNumber).toBe(932);
    expect(parsed?.puzzleDate).toBe("2026-11-18");
    expect(parsed?.score).toBe(75);
    expect(parsed?.summaryLabel).toBe("1:15");
    expect(parsed?.notation).toBe("t75");
  });

  it("returns null for unrelated text or malformed notations", () => {
    expect(queensGame.parse("Wordle 1,245 3/6\n\n🟩🟩🟩🟩🟩")).toBeNull();
    expect(queensGame.parse("Queens #932")).toBeNull();
    expect(queensGame.decodeNotation("34")).toBeNull();
    expect(queensGame.decodeNotation("t34", 2)).toBeNull();
  });
});
