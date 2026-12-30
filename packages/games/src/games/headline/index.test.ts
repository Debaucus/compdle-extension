import { describe, expect, it } from "vitest";
import { headlineGame } from "./index.js";

describe("headline parser", () => {
  it("parses Headline daily share text and roundtrips notation", () => {
    const sample = [
      "🗺️ Headline #293",
      "4,250/5,000",
      "",
      "🌎 850 • 42 mi off",
      "🌍 920 • 18 mi off",
      "🌏 780 • 120 mi off",
      "🌎 900 • 25 mi off",
      "🌐 800 • 95 mi off",
      "",
      "https://www.fromthethink.com/headline",
    ].join("\n");

    const parsed = headlineGame.parse(sample);
    expect(parsed).not.toBeNull();
    expect(parsed?.puzzleNumber).toBe(293);
    expect(parsed?.puzzleDate).toBe("2026-11-18");
    expect(parsed?.score).toBe(4250);
    expect(parsed?.maxScore).toBe(5000);
    expect(parsed?.won).toBe(true);
    expect(parsed?.notation).toBe("hl4250/5000:A850-42mi/E920-18mi/S780-120mi/A900-25mi/W800-95mi");

    const decoded = headlineGame.decodeNotation(parsed!.notation);
    expect(decoded?.summaryLabel).toBe("4,250/5,000");
    expect(decoded?.grid).toEqual(parsed?.grid);
  });
});
