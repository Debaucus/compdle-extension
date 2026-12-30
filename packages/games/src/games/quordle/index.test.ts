import { describe, expect, it } from "vitest";
import { compareGameScores } from "../../registry.js";
import { quordleGame } from "./index.js";

describe("quordleGame parser", () => {
  it("parses a standard winning Daily Quordle share for current puzzle date", () => {
    const sample = `Daily Quordle 1759
4️⃣6️⃣
7️⃣8️⃣
m-w.com/games/quordle/`;

    const parsed = quordleGame.parse(sample);
    expect(parsed).not.toBeNull();
    expect(parsed?.gameSlug).toBe("quordle");
    expect(parsed?.puzzleNumber).toBe(1759);
    expect(parsed?.puzzleDate).toBe("2026-11-18");
    expect(parsed?.score).toBe(25);
    expect(parsed?.maxScore).toBe(36);
    expect(parsed?.won).toBe(true);
    expect(parsed?.summaryLabel).toBe("25 guesses");
    expect(parsed?.metadata).toEqual({ quadrants: [4, 6, 7, 8], solved: 4 });
    expect(parsed?.notation).toBe("46/78");
    expect(parsed?.grid).toEqual(["4️⃣6️⃣", "7️⃣8️⃣"]);

    const decoded = quordleGame.decodeNotation(parsed!.notation);
    expect(decoded).toEqual({
      summaryLabel: "25 guesses",
      grid: ["4️⃣6️⃣", "7️⃣8️⃣"],
      metadata: { quadrants: [4, 6, 7, 8], solved: 4 },
    });
  });

  it("parses a failing Quordle share with red square and keycaps missing variation selector", () => {
    const sample = `Daily Quordle 1759
4\u20E3🟥
7\u20E38\u20E3`;

    const parsed = quordleGame.parse(sample);
    expect(parsed).not.toBeNull();
    expect(parsed?.puzzleNumber).toBe(1759);
    expect(parsed?.won).toBe(false);
    expect(parsed?.score).toBe(29);
    expect(parsed?.summaryLabel).toBe("X (3/4)");
    expect(parsed?.metadata).toEqual({ quadrants: [4, null, 7, 8], solved: 3 });
    expect(parsed?.notation).toBe("4X/78");
    expect(parsed?.grid).toEqual(["4️⃣🟥", "7️⃣8️⃣"]);

    const decoded = quordleGame.decodeNotation(parsed!.notation);
    expect(decoded).toEqual({
      summaryLabel: "X (3/4)",
      grid: ["4️⃣🟥", "7️⃣8️⃣"],
      metadata: { quadrants: [4, null, 7, 8], solved: 3 },
    });
  });

  it("returns null for unrelated text or malformed notations", () => {
    expect(quordleGame.parse("Wordle 1,245 3/6\n\n🟩🟩🟩🟩🟩")).toBeNull();
    expect(quordleGame.parse("Daily Quordle 1759\n4️⃣6️⃣")).toBeNull();
    expect(quordleGame.decodeNotation("06/78")).toBeNull();
    expect(quordleGame.decodeNotation("46/78", 2)).toBeNull();
  });

  it("ranks losses with more solved words ahead of fewer solved words even with higher guess sum", () => {
    const threeSolved = quordleGame.parse(`Daily Quordle 1759
8️⃣9️⃣
7️⃣🟥`)!;
    const twoSolved = quordleGame.parse(`Daily Quordle 1759
2️⃣3️⃣
🟥🟥`)!;

    // 8+9+7+10 = 34 > 2+3+10+10 = 25, yet 3/4 solved beats 2/4 solved
    expect(threeSolved.score).toBe(34);
    expect(twoSolved.score).toBe(25);
    expect(compareGameScores("quordle", threeSolved, twoSolved)).toBeLessThan(0);
    expect(compareGameScores("quordle", twoSolved, threeSolved)).toBeGreaterThan(0);
  });
});
