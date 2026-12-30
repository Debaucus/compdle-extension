import { describe, expect, it } from "vitest";
import { moviesnakeGame } from "./index.js";

describe("moviesnakeGame", () => {
  it("parses daily Movie Snake share text", () => {
    const sample = [
      "Movie Snake - 12/23/2026:",
      "",
      "7/9 Correct",
      "",
      "Score: 610",
      "",
      "🟩🟩🟩🟩⬜🟩⬜🟩🟩",
      "",
      "https://www.moviesnake.io",
    ].join("\n");
    const parsed = moviesnakeGame.parse(sample);
    expect(parsed).not.toBeNull();
    expect(parsed?.puzzleDate).toBe("2026-12-23");
    expect(parsed?.score).toBe(610);
    expect(parsed?.won).toBe(true);
    expect(parsed?.metadata?.correct).toBe(7);
    expect(parsed?.notation).toBe("ms610:c7:GGGGWGWGG");
    expect(
      moviesnakeGame.decodeNotation(parsed!.notation, 1)?.summaryLabel,
    ).toBe("610 (7/9)");
  });

  it("handles zero correct run", () => {
    const sample =
      "Movie Snake - 01/01/2024:\n\n0/9 Correct\n\nScore: 0\n\n⬜⬜⬜⬜⬜⬜⬜⬜⬜\n\nhttps://www.moviesnake.io";
    const parsed = moviesnakeGame.parse(sample);
    expect(parsed?.puzzleNumber).toBe(1);
    expect(parsed?.won).toBe(false);
    expect(parsed?.notation).toBe("ms0:c0:WWWWWWWWW");
  });
});
