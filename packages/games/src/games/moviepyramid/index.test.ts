import { describe, expect, it } from "vitest";
import { moviepyramidGame } from "./index.js";

describe("moviepyramidGame", () => {
  it("parses daily Movie Pyramid share text", () => {
    const sample = [
      "Movie Pyramid - 12/23/2026:",
      "",
      "7/10 Correct",
      "",
      "Score: 540",
      "",
      "        🟩",
      "     🟩⬜",
      "   🟩⬜🟩",
      " 🟩🟩⬜🟩",
      "",
      "https://www.moviepyramid.io",
    ].join("\n");
    const parsed = moviepyramidGame.parse(sample);
    expect(parsed).not.toBeNull();
    expect(parsed?.puzzleDate).toBe("2026-12-23");
    expect(parsed?.score).toBe(540);
    expect(parsed?.won).toBe(true);
    expect(parsed?.metadata?.correct).toBe(7);
    expect(parsed?.notation).toBe("mp540:c7:G/GW/GWG/GGWG");
    expect(
      moviepyramidGame.decodeNotation(parsed!.notation, 1)?.summaryLabel,
    ).toBe("540 (7/10)");
  });

  it("handles zero correct pyramid run", () => {
    const sample =
      "Movie Pyramid - 01/01/2024:\n\n0/10 Correct\n\nScore: 0\n\n        ⬜\n     ⬜⬜\n   ⬜⬜⬜\n ⬜⬜⬜⬜\n\nhttps://www.moviepyramid.io";
    const parsed = moviepyramidGame.parse(sample);
    expect(parsed?.puzzleNumber).toBe(1);
    expect(parsed?.won).toBe(false);
    expect(parsed?.score).toBe(0);
    expect(parsed?.notation).toBe("mp0:c0:W/WW/WWW/WWWW");
  });
});
