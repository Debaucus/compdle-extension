import { describe, expect, it } from "vitest";
import { electleGame } from "./index.js";

describe("electle parser", () => {
  it("parses Electle daily share text and roundtrips notation", () => {
    const sample = [
      "🏛️ Electle #270",
      "",
      "🌍❌ ↑",
      "🌍🟡 ↓",
      "🌍✅ ✅",
      "",
      "Play at: https://electle.fun",
      "#electle",
    ].join("\n");

    const parsed = electleGame.parse(sample);
    expect(parsed).not.toBeNull();
    expect(parsed?.puzzleNumber).toBe(270);
    expect(parsed?.puzzleDate).toBe("2026-11-18");
    expect(parsed?.score).toBe(3);
    expect(parsed?.won).toBe(true);
    expect(parsed?.notation).toBe("el3:XU/YD/GE");
    expect(electleGame.decodeNotation(parsed!.notation)?.grid).toEqual([
      "🌍❌ ↑",
      "🌍🟡 ↓",
      "🌍✅ ✅",
    ]);
  });
});
