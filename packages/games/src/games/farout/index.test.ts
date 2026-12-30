import { describe, expect, it } from "vitest";
import { faroutGame } from "./index.js";

describe("farout parser", () => {
  it("parses Far Out daily share text and roundtrips notation", () => {
    const sample = [
      "🎯 FAR OUT — Nov 18",
      "Q1: 🟢🟢🟢🟢🟢 Perfect",
      "Q2: 🟢🟢🟢🟢⚪ 2 under",
      "Q3: 🟡🟡⚪⚪⚪ 15 over",
      "Score: 84/100 🔥",
      "",
      "Play at",
      "https://www.faroutquiz.com",
    ].join("\n");

    const parsed = faroutGame.parse(sample, { fallbackDate: "2026-12-23" });
    expect(parsed).not.toBeNull();
    expect(parsed?.puzzleDate).toBe("2026-11-18");
    expect(parsed?.score).toBe(84);
    expect(parsed?.maxScore).toBe(100);
    expect(parsed?.notation).toBe("fo84:0p,2u,15o");

    const decoded = faroutGame.decodeNotation(parsed!.notation);
    expect(decoded?.summaryLabel).toBe("84/100");
    expect(decoded?.grid).toEqual(parsed?.grid);
  });
});
