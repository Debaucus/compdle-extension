import { describe, expect, it } from "vitest";
import { equationsGame } from "./index.js";

describe("equations parser", () => {
  it("parses Equations share text and roundtrips notation", () => {
    const sample = "Equations puzzle #412\nNice job!\n🟩 🟩 🟩\n🟥 🟥 🟥\n🟩 🟩 🟩";
    const parsed = equationsGame.parse(sample);
    expect(parsed).not.toBeNull();
    expect(parsed?.puzzleNumber).toBe(412);
    expect(parsed?.puzzleTitle).toBe("Nice job!");
    expect(parsed?.score).toBe(2);
    expect(parsed?.won).toBe(false);
    expect(parsed?.notation).toBe("eq2:GRG");
    expect(equationsGame.decodeNotation(parsed!.notation)?.grid).toEqual([
      "🟩 🟩 🟩",
      "🟥 🟥 🟥",
      "🟩 🟩 🟩",
    ]);
  });
});
