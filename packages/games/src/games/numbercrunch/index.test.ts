import { describe, expect, it } from "vitest";
import { numbercrunchGame } from "./index.js";

describe("numbercrunchGame", () => {
  it("parses perfect clear share text", () => {
    const sample =
      "Number Crunch #338\n\n14 moves - Perfect clear! ✨\n\nPlay now: https://numbercrunch.fun";
    const parsed = numbercrunchGame.parse(sample);
    expect(parsed).not.toBeNull();
    expect(parsed?.puzzleNumber).toBe(338);
    expect(parsed?.puzzleDate).toBe("2026-12-24");
    expect(parsed?.won).toBe(true);
    expect(parsed?.score).toBe(14);
    expect(parsed?.notation).toBe("ncr14p");
    expect(
      numbercrunchGame.decodeNotation(parsed!.notation, 1)?.summaryLabel,
    ).toBe("14 moves");
  });

  it("parses puzzle #1 and partial score", () => {
    const partial = numbercrunchGame.parse(
      "Number Crunch #1\n\nScore: 18 (14 moves + 4 remaining)\n\nPlay now: https://numbercrunch.fun",
    );
    expect(partial?.puzzleDate).toBe("2026-01-21");
    expect(partial?.won).toBe(false);
    expect(partial?.score).toBe(18);
    expect(partial?.notation).toBe("ncr18:14r4");
  });
});
