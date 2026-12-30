import { describe, expect, it } from "vitest";
import { miniGame } from "./index.js";

describe("miniGame parser", () => {
  it("parses an official NYT Mini Crossword share with URL", () => {
    const sample =
      "I solved the 11/18/2026 New York Times Mini Crossword in 0:45! https://www.nytimes.com/badges/games/mini.html?d=2026-11-18&t=45&c=abc";

    const parsed = miniGame.parse(sample);
    expect(parsed).not.toBeNull();
    expect(parsed?.gameSlug).toBe("mini");
    expect(parsed?.puzzleDate).toBe("2026-11-18");
    expect(parsed?.score).toBe(45);
    expect(parsed?.won).toBe(true);
    expect(parsed?.summaryLabel).toBe("0:45");
  });

  it("parses weekday + named date Mini Crossword shares", () => {
    const sample =
      "I solved the Wednesday November 18, 2026 New York Times Mini Crossword in 1:12!";

    const parsed = miniGame.parse(sample);
    expect(parsed).not.toBeNull();
    expect(parsed?.puzzleDate).toBe("2026-11-18");
    expect(parsed?.score).toBe(72);
    expect(parsed?.summaryLabel).toBe("1:12");
  });
});
