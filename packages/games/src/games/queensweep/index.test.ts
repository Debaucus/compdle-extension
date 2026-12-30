import { describe, expect, it } from "vitest";
import { queensweepGame } from "./index.js";

describe("queensweep parser", () => {
  it("parses QueenSweep share text and roundtrips notation", () => {
    const sample =
      "Perfect! QueenSweep #291\n\n⏱️ 1:24\n❌ 0 mistakes\n\nhttps://playqueensweep.com/s/291-84-0-2026-11-18";
    const parsed = queensweepGame.parse(sample);
    expect(parsed).not.toBeNull();
    expect(parsed?.puzzleNumber).toBe(291);
    expect(parsed?.puzzleDate).toBe("2026-11-18");
    expect(parsed?.score).toBe(84);
    expect(parsed?.won).toBe(true);
    expect(parsed?.notation).toBe("qs84m0");
    expect(queensweepGame.decodeNotation(parsed!.notation)?.summaryLabel).toBe(
      "1:24 (0 mistakes)",
    );
  });
});
