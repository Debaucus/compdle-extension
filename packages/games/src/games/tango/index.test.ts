import { describe, expect, it } from "vitest";
import { tangoGame } from "./index.js";

describe("tangoGame parser", () => {
  it("parses a standard LinkedIn Tango share for current puzzle date", () => {
    const sample = `Tango #772 | 0:48 ☀️🌙
https://lnkd.in/tango`;

    const parsed = tangoGame.parse(sample);
    expect(parsed).not.toBeNull();
    expect(parsed?.gameSlug).toBe("tango");
    expect(parsed?.puzzleNumber).toBe(772);
    expect(parsed?.puzzleDate).toBe("2026-11-18");
    expect(parsed?.score).toBe(48);
    expect(parsed?.maxScore).toBe(600);
    expect(parsed?.won).toBe(true);
    expect(parsed?.summaryLabel).toBe("0:48");
    expect(parsed?.grid).toEqual([]);
    expect(parsed?.metadata).toEqual({ seconds: 48 });
    expect(parsed?.notation).toBe("t48");

    const decoded = tangoGame.decodeNotation(parsed!.notation);
    expect(decoded).toEqual({
      summaryLabel: "0:48",
      grid: [],
      metadata: { seconds: 48 },
    });
  });

  it("parses a conversational Tango share", () => {
    const sample = "I solved Tango #772 in 1:24! ☀️🌙";

    const parsed = tangoGame.parse(sample);
    expect(parsed).not.toBeNull();
    expect(parsed?.puzzleNumber).toBe(772);
    expect(parsed?.puzzleDate).toBe("2026-11-18");
    expect(parsed?.score).toBe(84);
    expect(parsed?.summaryLabel).toBe("1:24");
    expect(parsed?.notation).toBe("t84");
  });

  it("returns null for unrelated text or malformed notations", () => {
    expect(tangoGame.parse("Wordle 1,245 3/6\n\n🟩🟩🟩🟩🟩")).toBeNull();
    expect(tangoGame.parse("Tango #772")).toBeNull();
    expect(tangoGame.decodeNotation("48")).toBeNull();
    expect(tangoGame.decodeNotation("t48", 2)).toBeNull();
  });
});
