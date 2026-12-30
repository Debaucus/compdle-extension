import { describe, expect, it } from "vitest";
import { dailyakariGame } from "./index.js";

describe("dailyakari parser", () => {
  it("parses standard Daily Akari share text and roundtrips notation", () => {
    const sample =
      "Daily Akari 😊 681\nNov 18, 2026 (Wed)\n✅ Solved  🕓 1:42\nhttps://dailyakari.com/";
    const parsed = dailyakariGame.parse(sample);
    expect(parsed).not.toBeNull();
    expect(parsed?.puzzleNumber).toBe(681);
    expect(parsed?.puzzleDate).toBe("2026-11-18");
    expect(parsed?.score).toBe(102);
    expect(parsed?.won).toBe(true);
    expect(parsed?.notation).toBe("da102");
    expect(dailyakariGame.decodeNotation(parsed!.notation)?.summaryLabel).toBe("1:42");
  });

  it("parses pro/accuracy mode share text", () => {
    const sample =
      "Daily Akari 😊 681\n✅Nov 18, 2026 (Wed)✅\n🌟 100%  🕓 1:15\nhttps://dailyakari.com/";
    const parsed = dailyakariGame.parse(sample);
    expect(parsed).not.toBeNull();
    expect(parsed?.score).toBe(75);
    expect(parsed?.notation).toBe("da75:a100");
    expect(dailyakariGame.decodeNotation(parsed!.notation)?.summaryLabel).toBe("1:15 (100%)");
  });
});
