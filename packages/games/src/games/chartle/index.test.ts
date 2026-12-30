import { describe, expect, it } from "vitest";
import { chartleGame } from "./index.js";

describe("chartle parser", () => {
  it("parses winning Chartle share text and roundtrips notation", () => {
    const sample = [
      "📈 Chartle for November 18, 2026: GDP per capita",
      "",
      "Guessed in 3 tries",
      "🟥🟥✅⬜️⬜️",
      "",
      "Play at https://chartle.cc",
    ].join("\n");
    const parsed = chartleGame.parse(sample);
    expect(parsed).not.toBeNull();
    expect(parsed?.puzzleDate).toBe("2026-11-18");
    expect(parsed?.puzzleTitle).toBe("GDP per capita");
    expect(parsed?.score).toBe(3);
    expect(parsed?.won).toBe(true);
    expect(parsed?.notation).toBe("ch3/5:RRGWW");
    expect(chartleGame.decodeNotation(parsed!.notation)?.grid).toEqual(["🟥🟥✅⬜⬜"]);
  });

  it("parses losing Chartle share text", () => {
    const sample = [
      "📈 Chartle for November 18, 2026: GDP per capita",
      "",
      "Failed to guess",
      "🟥🟥🟥🟥🟥",
      "",
      "Play at https://chartle.cc",
    ].join("\n");
    const parsed = chartleGame.parse(sample);
    expect(parsed?.won).toBe(false);
    expect(parsed?.summaryLabel).toBe("X/5");
    expect(parsed?.notation).toBe("chX/5:RRRRR");
  });
});
