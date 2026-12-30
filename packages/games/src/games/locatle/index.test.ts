import { describe, expect, it } from "vitest";
import { locatleGame } from "./index.js";

describe("locatle parser", () => {
  it("parses winning Locatle share text and roundtrips notation", () => {
    const sample = "Locatle #1628 with 3 guesses.\n420 km\n120 km\n0 km 🎉\nhttps://locatle.strct.net";
    const parsed = locatleGame.parse(sample);
    expect(parsed).not.toBeNull();
    expect(parsed?.puzzleNumber).toBe(1628);
    expect(parsed?.puzzleDate).toBe("2026-11-18");
    expect(parsed?.score).toBe(3);
    expect(parsed?.won).toBe(true);
    expect(parsed?.notation).toBe("lc3k:420,120,0");
    expect(locatleGame.decodeNotation(parsed!.notation)?.grid).toEqual([
      "420 km",
      "120 km",
      "0 km 🎉",
    ]);
  });

  it("parses lost Locatle share text in miles", () => {
    const sample =
      "Locatle #1628. Game was lost.\n1200 miles\n850 miles\n600 miles\n420 miles\n310 miles\n200 miles ❌\nhttps://locatle.strct.net";
    const parsed = locatleGame.parse(sample);
    expect(parsed).not.toBeNull();
    expect(parsed?.won).toBe(false);
    expect(parsed?.score).toBe(7);
    expect(parsed?.summaryLabel).toBe("X/6");
    expect(parsed?.notation).toBe("lcXm:1200,850,600,420,310,200");
  });
});
