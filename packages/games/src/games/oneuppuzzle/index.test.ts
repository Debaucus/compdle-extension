import { describe, expect, it } from "vitest";
import { oneuppuzzleGame } from "./index.js";

describe("oneuppuzzle parser", () => {
  it("parses One Up Puzzle share text and roundtrips notation", () => {
    const sample = "I solved One Up #973 in 1:42. Can you beat me?\nhttps://oneuppuzzle.com/";
    const parsed = oneuppuzzleGame.parse(sample);
    expect(parsed).not.toBeNull();
    expect(parsed?.puzzleNumber).toBe(973);
    expect(parsed?.puzzleDate).toBe("2026-11-18");
    expect(parsed?.score).toBe(102);
    expect(parsed?.won).toBe(true);
    expect(parsed?.notation).toBe("ou102");
    expect(oneuppuzzleGame.decodeNotation(parsed!.notation)?.summaryLabel).toBe("1:42");
  });
});
