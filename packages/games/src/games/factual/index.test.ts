import { describe, expect, it } from "vitest";
import { factualGame } from "./index.js";

describe("factual parser", () => {
  it("parses Factual daily share text and roundtrips notation", () => {
    const sample = [
      "www.playfactual.com November 18",
      "100🎯 95🔥 85🎉 72🙂 61😐 48😬",
      "Final score: 461",
    ].join("\n");

    const parsed = factualGame.parse(sample, { fallbackDate: "2026-12-23" });
    expect(parsed).not.toBeNull();
    expect(parsed?.puzzleDate).toBe("2026-11-18");
    expect(parsed?.score).toBe(461);
    expect(parsed?.maxScore).toBe(600);
    expect(parsed?.notation).toBe("fc461:100,95,85,72,61,48");
    const decoded = factualGame.decodeNotation(parsed!.notation);
    expect(decoded?.summaryLabel).toBe("461/600");
    expect(decoded?.grid).toEqual(parsed?.grid);
  });
});
