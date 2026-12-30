import { describe, expect, it } from "vitest";
import { dailyheadlinesGame } from "./index.js";

describe("dailyheadlines parser", () => {
  it("parses The Daily Headlines share text and roundtrips notation", () => {
    const sample =
      "📰 www.daily-headlines.com 📰\nNovember 18\n100🎯 95🏆 85🥈 72👍 60🤷\nFinal score: 412";
    const parsed = dailyheadlinesGame.parse(sample, { fallbackDate: "2026-12-23" });
    expect(parsed).not.toBeNull();
    expect(parsed?.puzzleDate).toBe("2026-11-18");
    expect(parsed?.score).toBe(412);
    expect(parsed?.won).toBe(true);
    expect(parsed?.notation).toBe("dh412:100-0,95-1,85-2,72-4,60-5");
    expect(dailyheadlinesGame.decodeNotation(parsed!.notation)?.grid).toEqual([
      "100🎯 95🏆 85🥈 72👍 60🤷",
    ]);
  });
});
