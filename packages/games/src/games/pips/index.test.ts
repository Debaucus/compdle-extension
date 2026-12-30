import { describe, expect, it } from "vitest";
import { pipsGame } from "./index.js";

describe("pipsGame parser", () => {
  it("parses a multi-tier Pips share with cookies", () => {
    const sample = `Pips #92
Easy 🟢 0:15 🍪
Medium 🟡 0:32 🍪
Hard 🔴 0:54 🍪`;

    const parsed = pipsGame.parse(sample);
    expect(parsed).not.toBeNull();
    expect(parsed?.gameSlug).toBe("pips");
    expect(parsed?.puzzleNumber).toBe(92);
    expect(parsed?.puzzleDate).toBe("2025-11-17");
    expect(parsed?.score).toBe(101);
    expect(parsed?.summaryLabel).toBe("1:41 (3/3)");
    expect(parsed?.grid).toEqual([
      "🟢 Easy 0:15 🍪",
      "🟡 Medium 0:32 🍪",
      "🔴 Hard 0:54 🍪",
    ]);
  });

  it("parses a single-line Pips share", () => {
    const sample = "Pips #458 Hard 🔴 0:49 🍪";
    const parsed = pipsGame.parse(sample);
    expect(parsed).not.toBeNull();
    expect(parsed?.puzzleNumber).toBe(458);
    expect(parsed?.puzzleDate).toBe("2026-11-18");
    expect(parsed?.score).toBe(49);
    expect(parsed?.summaryLabel).toBe("Hard 0:49");
  });
});
