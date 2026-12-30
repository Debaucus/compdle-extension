import { describe, expect, it } from "vitest";
import { crosswordGame } from "./index.js";

describe("crosswordGame parser", () => {
  it("parses an official NYT Daily Crossword share", () => {
    const sample =
      "I solved the 11/18/2026 New York Times Crossword in 8:42! https://www.nytimes.com/badges/games/daily.html?d=2026-11-18&t=522";

    const parsed = crosswordGame.parse(sample);
    expect(parsed).not.toBeNull();
    expect(parsed?.gameSlug).toBe("crossword");
    expect(parsed?.puzzleDate).toBe("2026-11-18");
    expect(parsed?.score).toBe(522);
    expect(parsed?.summaryLabel).toBe("8:42");
  });

  it("does not match Mini Crossword shares", () => {
    const miniSample =
      "I solved the 11/18/2026 New York Times Mini Crossword in 0:45!";
    expect(crosswordGame.parse(miniSample)).toBeNull();
  });
});
