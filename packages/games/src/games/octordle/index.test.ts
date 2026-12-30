import { describe, expect, it } from "vitest";
import { compareGameScores } from "../../registry.js";
import { octordleGame } from "./index.js";

describe("octordleGame parser", () => {
  it("parses a winning Daily Octordle share for current puzzle date", () => {
    const sample = `Daily Octordle #1759
4️⃣6️⃣
7️⃣8️⃣
9️⃣🔟
🕚🕛
Score: 67`;

    const parsed = octordleGame.parse(sample);
    expect(parsed).not.toBeNull();
    expect(parsed?.gameSlug).toBe("octordle");
    expect(parsed?.puzzleNumber).toBe(1759);
    expect(parsed?.puzzleDate).toBe("2026-11-18");
    expect(parsed?.score).toBe(67);
    expect(parsed?.maxScore).toBe(104);
    expect(parsed?.won).toBe(true);
    expect(parsed?.summaryLabel).toBe("Score: 67");
    expect(parsed?.metadata).toEqual({
      boards: [4, 6, 7, 8, 9, 10, 11, 12],
      solved: 8,
      score: 67,
    });
    expect(parsed?.notation).toBe("67:46/78/9A/BC");
    expect(parsed?.grid).toEqual(["4️⃣6️⃣", "7️⃣8️⃣", "9️⃣🔟", "🕚🕛"]);

    const decoded = octordleGame.decodeNotation(parsed!.notation);
    expect(decoded).toEqual({
      summaryLabel: "Score: 67",
      grid: ["4️⃣6️⃣", "7️⃣8️⃣", "9️⃣🔟", "🕚🕛"],
      metadata: {
        boards: [4, 6, 7, 8, 9, 10, 11, 12],
        solved: 8,
        score: 67,
      },
    });
  });

  it("parses a failing Octordle share with 13-guess clock and red square without explicit score", () => {
    const sample = `Daily Octordle #1759
4️⃣6️⃣
7️⃣8️⃣
9️⃣🔟
🕐🟥`;

    const parsed = octordleGame.parse(sample);
    expect(parsed).not.toBeNull();
    expect(parsed?.puzzleNumber).toBe(1759);
    expect(parsed?.won).toBe(false);
    expect(parsed?.score).toBe(71);
    expect(parsed?.summaryLabel).toBe("X (7/8)");
    expect(parsed?.metadata).toEqual({
      boards: [4, 6, 7, 8, 9, 10, 13, null],
      solved: 7,
      score: 71,
    });
    expect(parsed?.notation).toBe("71:46/78/9A/DX");
    expect(parsed?.grid).toEqual(["4️⃣6️⃣", "7️⃣8️⃣", "9️⃣🔟", "🕐🟥"]);

    const decoded = octordleGame.decodeNotation(parsed!.notation);
    expect(decoded?.summaryLabel).toBe("X (7/8)");
  });

  it("returns null for unrelated text or malformed notations", () => {
    expect(octordleGame.parse("Daily Quordle 1759\n4️⃣6️⃣\n7️⃣8️⃣")).toBeNull();
    expect(octordleGame.parse("Daily Octordle #1759\n4️⃣6️⃣\n7️⃣8️⃣")).toBeNull();
    expect(octordleGame.decodeNotation("67:46/78/9A/ZZ")).toBeNull();
    expect(octordleGame.decodeNotation("67:46/78/9A/BC", 2)).toBeNull();
  });

  it("ranks losses with more solved boards ahead of fewer solved boards", () => {
    const sevenSolved = octordleGame.parse(`Daily Octordle #1759
9️⃣🔟
🕚🕛
🕐9️⃣
8️⃣🟥`)!;
    const fiveSolved = octordleGame.parse(`Daily Octordle #1759
1️⃣2️⃣
3️⃣4️⃣
5️⃣🟥
🟥🟥`)!;

    expect(sevenSolved.summaryLabel).toBe("X (7/8)");
    expect(fiveSolved.summaryLabel).toBe("X (5/8)");
    expect(sevenSolved.score).toBeGreaterThan(fiveSolved.score);
    expect(compareGameScores("octordle", sevenSolved, fiveSolved)).toBeLessThan(0);
    expect(compareGameScores("octordle", fiveSolved, sevenSolved)).toBeGreaterThan(0);
  });
});
