import { describe, expect, it } from "vitest";
import { platedleGame } from "./index.js";

describe("platedle parser", () => {
  it("parses winning Platedle share text and roundtrips notation", () => {
    const sample =
      "Platedle #43 🚘 4/6\n🟦🟨🟧✅\nBetter than 68% of players\nhttps://platedle.day/";
    const parsed = platedleGame.parse(sample);
    expect(parsed).not.toBeNull();
    expect(parsed?.puzzleNumber).toBe(43);
    expect(parsed?.puzzleDate).toBe("2026-11-18");
    expect(parsed?.score).toBe(4);
    expect(parsed?.won).toBe(true);
    expect(parsed?.notation).toBe("pl4:BYOG");
    expect(platedleGame.decodeNotation(parsed!.notation)?.grid).toEqual(["🟦🟨🟧✅"]);
  });

  it("parses extra-guess Platedle share text", () => {
    const sample = "Platedle #43 🚘 X/6 +1\n🟦🟧🟨🟥🟥🟥➕✅\nhttps://platedle.day/";
    const parsed = platedleGame.parse(sample);
    expect(parsed).not.toBeNull();
    expect(parsed?.won).toBe(false);
    expect(parsed?.score).toBe(7);
    expect(parsed?.summaryLabel).toBe("X/6 +1");
    expect(parsed?.notation).toBe("plXe:BOYRRR+G");
  });
});
