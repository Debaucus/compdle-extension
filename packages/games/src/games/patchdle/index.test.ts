import { describe, expect, it } from "vitest";
import { getPuzzleNumberForDate } from "../../normalize.js";
import { patchdleGame } from "./index.js";

describe("patchdleGame", () => {
  it("parses a winning share text", () => {
    const sample = `Patchdle #1 3/6
🟥🟨🟩
patchdle.com`;
    const parsed = patchdleGame.parse(sample);
    expect(parsed).not.toBeNull();
    expect(parsed?.gameSlug).toBe("patchdle");
    expect(parsed?.puzzleNumber).toBe(1);
    expect(parsed?.puzzleDate).toBe("2026-06-09");
    expect(parsed?.score).toBe(3);
    expect(parsed?.won).toBe(true);
    expect(parsed?.summaryLabel).toBe("3/6");
    expect(parsed?.notation).toBe("ptc3:RYG");
    expect(patchdleGame.decodeNotation(parsed!.notation)).toEqual({
      summaryLabel: "3/6",
      grid: ["🟥🟨🟩"],
      metadata: { won: true, archive: false },
    });
  });

  it("parses a losing archive share text with skips", () => {
    const sample = `Patchdle #2 X/6
⬜🟥🟨🟥⬜🟥
patchdle.com/archive/2`;
    const parsed = patchdleGame.parse(sample);
    expect(parsed).not.toBeNull();
    expect(parsed?.puzzleNumber).toBe(2);
    expect(parsed?.puzzleDate).toBe("2026-06-10");
    expect(parsed?.score).toBe(7);
    expect(parsed?.won).toBe(false);
    expect(parsed?.summaryLabel).toBe("X/6");
    expect(parsed?.notation).toBe("ptcXa:WRYRWR");
  });

  it("computes puzzle #1 on 2026-06-09", () => {
    expect(getPuzzleNumberForDate(patchdleGame.epochDate, "2026-06-09")).toBe(1);
    expect(getPuzzleNumberForDate(patchdleGame.epochDate, "2026-06-10")).toBe(2);
  });
});
