import { describe, expect, it } from "vitest";
import { crossclimbGame } from "./index.js";

describe("crossclimbGame parser", () => {
  it("parses a standard LinkedIn Crossclimb share for current puzzle date", () => {
    const sample = `Crossclimb #932 | 1:12 🪜
https://lnkd.in/crossclimb`;

    const parsed = crossclimbGame.parse(sample);
    expect(parsed).not.toBeNull();
    expect(parsed?.gameSlug).toBe("crossclimb");
    expect(parsed?.puzzleNumber).toBe(932);
    expect(parsed?.puzzleDate).toBe("2026-11-18");
    expect(parsed?.score).toBe(72);
    expect(parsed?.maxScore).toBe(600);
    expect(parsed?.won).toBe(true);
    expect(parsed?.summaryLabel).toBe("1:12");
    expect(parsed?.grid).toEqual([]);
    expect(parsed?.metadata).toEqual({ seconds: 72 });
    expect(parsed?.notation).toBe("t72");

    const decoded = crossclimbGame.decodeNotation(parsed!.notation);
    expect(decoded).toEqual({
      summaryLabel: "1:12",
      grid: [],
      metadata: { seconds: 72 },
    });
  });

  it("parses a conversational Crossclimb share", () => {
    const sample = "I solved Crossclimb #932 in 0:55! 🪜";

    const parsed = crossclimbGame.parse(sample);
    expect(parsed).not.toBeNull();
    expect(parsed?.puzzleNumber).toBe(932);
    expect(parsed?.puzzleDate).toBe("2026-11-18");
    expect(parsed?.score).toBe(55);
    expect(parsed?.summaryLabel).toBe("0:55");
    expect(parsed?.notation).toBe("t55");
  });

  it("returns null for unrelated text or malformed notations", () => {
    expect(crossclimbGame.parse("Wordle 1,245 3/6\n\n🟩🟩🟩🟩🟩")).toBeNull();
    expect(crossclimbGame.parse("Crossclimb #932")).toBeNull();
    expect(crossclimbGame.decodeNotation("72")).toBeNull();
    expect(crossclimbGame.decodeNotation("t72", 2)).toBeNull();
  });
});
