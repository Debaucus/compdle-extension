import { describe, expect, it } from "vitest";
import { guesstheaudioGame } from "./index.js";

describe("guesstheaudioGame", () => {
  it("parses winning share text", () => {
    const sample =
      "#GuessTheAudio #1330\n\n🔊 🟥🟨🟩⬜⬜⬜\n\nhttps://GuessTheAudio.com";
    const parsed = guesstheaudioGame.parse(sample);
    expect(parsed).not.toBeNull();
    expect(parsed?.puzzleNumber).toBe(1330);
    expect(parsed?.puzzleDate).toBe("2026-12-23");
    expect(parsed?.won).toBe(true);
    expect(parsed?.score).toBe(3);
    expect(parsed?.notation).toBe("ga3/6:RYGWWW");
    expect(
      guesstheaudioGame.decodeNotation(parsed!.notation, 1)?.summaryLabel,
    ).toBe("3/6");
  });

  it("parses loss share text and puzzle #1", () => {
    const loss = guesstheaudioGame.parse(
      "#GuessTheAudio #1\n\n🔊 🟥🟥🟥🟥🟥🟥\n\nhttps://GuessTheAudio.com",
    );
    expect(loss?.puzzleDate).toBe("2023-05-04");
    expect(loss?.won).toBe(false);
    expect(loss?.score).toBe(7);
    expect(loss?.notation).toBe("gaX/6:RRRRRR");
  });
});
