import { describe, expect, it } from "vitest";
import { riffdleGame } from "./index.js";

describe("riffdleGame", () => {
  it("parses winning share text", () => {
    const sample =
      "Riffdle #201\nlvl: 🌶️\n\nBoogie Bard 🎶 3 attempts · 1 clue\n\n🟦🟪⬛🟪🟦⬛🟦\n🟦🟦🟦🟪🟦🟦⬛\n🟦🟦🟦🟦🟦🟦🟦\n\nhttps://www.synthia.space/riffdle";
    const parsed = riffdleGame.parse(sample);
    expect(parsed).not.toBeNull();
    expect(parsed?.puzzleNumber).toBe(201);
    expect(parsed?.puzzleDate).toBe("2026-12-24");
    expect(parsed?.won).toBe(true);
    expect(parsed?.score).toBe(3);
    expect(parsed?.metadata.level).toBe(1);
    expect(parsed?.metadata.clues).toBe(1);
    expect(riffdleGame.decodeNotation(parsed!.notation, 1)?.summaryLabel).toBe(
      "3 attempts",
    );
  });

  it("parses puzzle #1 and loss", () => {
    const loss = riffdleGame.parse(
      "Riffdle #1\nlvl: 🌶️🌶️🌶️\n\nOut of Tune 2 attempts · No clues\n\n🟦🟪⬛⬛🟪🟦⬛\n🟦⬛🟪⬛⬛🟦⬛\n\nhttps://www.synthia.space/riffdle",
    );
    expect(loss?.puzzleDate).toBe("2026-06-07");
    expect(loss?.won).toBe(false);
    expect(loss?.metadata.level).toBe(3);
    expect(loss?.metadata.clues).toBe(0);
  });
});
