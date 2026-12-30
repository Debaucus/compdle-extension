import { describe, expect, it } from "vitest";
import { getPuzzleNumberForDate } from "../../normalize.js";
import { aitaguesserGame } from "./index.js";

describe("aitaguesserGame", () => {
  it("parses a daily share text", () => {
    const sample = `AITA Guesser 432 2/3
✅ ❌ ✅

Play AITA Guesser: https://muhashi.com/aita-guesser`;
    const parsed = aitaguesserGame.parse(sample);
    expect(parsed).not.toBeNull();
    expect(parsed?.gameSlug).toBe("aitaguesser");
    expect(parsed?.puzzleNumber).toBe(432);
    expect(parsed?.puzzleDate).toBe("2026-12-24");
    expect(parsed?.score).toBe(2);
    expect(parsed?.won).toBe(true);
    expect(parsed?.summaryLabel).toBe("2/3");
    expect(parsed?.notation).toBe("ait2:GRG");
  });

  it("parses a 0/3 loss share text", () => {
    const sample = `AITA Guesser 1 0/3
❌ ❌ ❌

Play AITA Guesser: https://muhashi.com/aita-guesser`;
    const parsed = aitaguesserGame.parse(sample);
    expect(parsed).not.toBeNull();
    expect(parsed?.puzzleNumber).toBe(1);
    expect(parsed?.puzzleDate).toBe("2025-10-19");
    expect(parsed?.score).toBe(0);
    expect(parsed?.won).toBe(false);
    expect(parsed?.notation).toBe("ait0:RRR");
  });

  it("computes puzzle #1 on 2025-10-19", () => {
    expect(getPuzzleNumberForDate(aitaguesserGame.epochDate, "2025-10-19")).toBe(1);
    expect(getPuzzleNumberForDate(aitaguesserGame.epochDate, "2026-12-24")).toBe(432);
  });
});
