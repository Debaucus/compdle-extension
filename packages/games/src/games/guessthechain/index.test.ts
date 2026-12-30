import { describe, expect, it } from "vitest";
import { guessthechainGame } from "./index.js";

describe("guessthechain parser", () => {
  it("parses Guess the Chain share text and roundtrips notation", () => {
    const sample = [
      "Guess the Chain #45 4/6",
      "💡 No clues used",
      "🟥🟧🟨✅",
      "https://guessthechain.com",
    ].join("\n");

    const parsed = guessthechainGame.parse(sample);
    expect(parsed).not.toBeNull();
    expect(parsed?.puzzleNumber).toBe(45);
    expect(parsed?.puzzleDate).toBe("2026-11-18");
    expect(parsed?.score).toBe(4);
    expect(parsed?.won).toBe(true);
    expect(parsed?.notation).toBe("gtc4/6:c0:ROYG");
    expect(guessthechainGame.decodeNotation(parsed!.notation)?.grid).toEqual(["🟥🟧🟨✅"]);
  });
});
