import { describe, expect, it } from "vitest";
import { luckleGame } from "./index.js";

describe("luckleGame", () => {
  it("parses Luckle Daily share text with level breakdown and streak", () => {
    const sample =
      "Luckle Daily — 2026-12-24 🎲\nTotal Rolls: 42 | L1: 5 | L2: 12 | L3: 25\nTime: 1:14 | Streak: 3\nhttps://luckle.org/";
    const parsed = luckleGame.parse(sample);
    expect(parsed).not.toBeNull();
    expect(parsed?.puzzleDate).toBe("2026-12-24");
    expect(parsed?.puzzleNumber).toBe(20261224);
    expect(parsed?.score).toBe(42);
    expect(parsed?.won).toBe(true);
    expect(parsed?.metadata).toEqual({
      won: true,
      l1: 5,
      l2: 12,
      l3: 25,
      seconds: 74,
      streak: 3,
    });
    expect(parsed?.notation).toBe("lck42a5b12c25t74s3");
    const decoded = luckleGame.decodeNotation(parsed!.notation, 1);
    expect(decoded?.summaryLabel).toBe("42 rolls");
    expect(decoded?.grid).toEqual([
      "Total Rolls: 42 | L1: 5 | L2: 12 | L3: 25",
      "Time: 1:14 | Streak: 3",
    ]);
  });

  it("handles singular roll and zero-minute duration", () => {
    const parsed = luckleGame.parse(
      "Luckle Daily — 2026-12-01 🎲\nTotal Rolls: 1 | L1: 1 | L2: 0 | L3: 0\nTime: 0:04 | Streak: 1\nhttps://luckle.org/",
    );
    expect(parsed?.score).toBe(1);
    expect(parsed?.summaryLabel).toBe("1 roll");
    expect(parsed?.notation).toBe("lck1a1b0c0t4s1");
  });

  it("rejects unrelated text", () => {
    expect(luckleGame.parse("Wordle 1234 3/6\n🟩🟩🟩🟩🟩")).toBeNull();
  });
});
