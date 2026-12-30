import { describe, expect, it } from "vitest";
import { guessthehouseGame } from "./index.js";

describe("guessthehouse parser", () => {
  it("parses winning Guess The House share text", () => {
    const sample = "#GuessTheHouse #785\n\n🏠 🟥🟥🟨🟩⬜⬜\n\nhttps://GuessThe.House";
    const parsed = guessthehouseGame.parse(sample);
    expect(parsed).not.toBeNull();
    expect(parsed?.puzzleNumber).toBe(785);
    expect(parsed?.puzzleDate).toBe("2026-11-18");
    expect(parsed?.score).toBe(4);
    expect(parsed?.won).toBe(true);
    expect(parsed?.notation).toBe("gh4/6:RRYGWW");
    const decoded = guessthehouseGame.decodeNotation(parsed!.notation);
    expect(decoded?.grid).toEqual(["🏠 🟥🟥🟨🟩⬜⬜"]);
  });

  it("parses losing Guess The House share text", () => {
    const sample = "#GuessTheHouse #785\n\n🏠 🟥🟥🟨🟥🟥🟥\n\nhttps://GuessThe.House";
    const parsed = guessthehouseGame.parse(sample);
    expect(parsed?.won).toBe(false);
    expect(parsed?.score).toBe(7);
    expect(parsed?.summaryLabel).toBe("X/6");
    expect(parsed?.notation).toBe("ghX/6:RRYRRR");
  });
});
