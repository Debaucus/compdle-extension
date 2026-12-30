import { describe, expect, it } from "vitest";
import { guessthemovieGame } from "./index.js";

describe("guessthemovieGame", () => {
  it("parses winning share text", () => {
    const sample =
      "#GuessTheMovie #812\n\n🎥 🟥🟨🟩⬜⬜⬜\n\nhttps://GuessTheMovie.Name";
    const parsed = guessthemovieGame.parse(sample);
    expect(parsed).not.toBeNull();
    expect(parsed?.puzzleNumber).toBe(812);
    expect(parsed?.puzzleDate).toBe("2026-12-23");
    expect(parsed?.won).toBe(true);
    expect(parsed?.score).toBe(3);
    expect(parsed?.notation).toBe("gm3/6:RYGWWW");
    expect(
      guessthemovieGame.decodeNotation(parsed!.notation, 1)?.summaryLabel,
    ).toBe("3/6");
  });

  it("parses loss share text and puzzle #1", () => {
    const loss = guessthemovieGame.parse(
      "#GuessTheMovie #1\n\n🎥 🟥🟥🟥🟥🟥🟥\n\nhttps://GuessTheMovie.Name",
    );
    expect(loss?.puzzleDate).toBe("2024-10-03");
    expect(loss?.won).toBe(false);
    expect(loss?.score).toBe(7);
    expect(loss?.notation).toBe("gmX/6:RRRRRR");
  });
});
