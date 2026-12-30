import { describe, expect, it } from "vitest";
import { getPuzzleNumberForDate } from "../../normalize.js";
import { poemdleGame } from "./index.js";

describe("poemdleGame", () => {
  it("parses a winning share text", () => {
    const sample = `Poemdle #358 3/5
🟥🟨🟩
https://poemdle.org/`;
    const parsed = poemdleGame.parse(sample);
    expect(parsed).not.toBeNull();
    expect(parsed?.gameSlug).toBe("poemdle");
    expect(parsed?.puzzleNumber).toBe(358);
    expect(parsed?.puzzleDate).toBe("2026-12-24");
    expect(parsed?.score).toBe(3);
    expect(parsed?.won).toBe(true);
    expect(parsed?.summaryLabel).toBe("3/5");
    expect(parsed?.notation).toBe("pmd3:RYG");
  });

  it("parses a losing share text with skips and computes puzzle #1", () => {
    const sample = `Poemdle #1 X/5
⬜🟥🟨⬜🟥
https://poemdle.org/`;
    const parsed = poemdleGame.parse(sample);
    expect(parsed?.puzzleDate).toBe("2026-01-01");
    expect(parsed?.score).toBe(6);
    expect(parsed?.won).toBe(false);
    expect(parsed?.summaryLabel).toBe("X/5");
    expect(parsed?.notation).toBe("pmdX:WRYWR");
    expect(getPuzzleNumberForDate(poemdleGame.epochDate, "2026-01-01")).toBe(1);
  });
});
