import { describe, expect, it } from "vitest";
import { perfectpitchpuzzleGame } from "./index.js";

describe("perfectpitchpuzzleGame", () => {
  it("parses winning share text", () => {
    const sample =
      "Perfect Pitch Puzzle - Song #1237 3/6 - Piano 🎹 🎵 🏅\n🟨⬛🟩⬛🟨⬛\n🟩🟩⬛🟨🟩⬛\n🟩🟩🟩🟩🟩🟩\n⬛⬛⬛⬛⬛⬛\n⬛⬛⬛⬛⬛⬛\n⬛⬛⬛⬛⬛⬛";
    const parsed = perfectpitchpuzzleGame.parse(sample);
    expect(parsed).not.toBeNull();
    expect(parsed?.puzzleNumber).toBe(1237);
    expect(parsed?.puzzleDate).toBe("2026-12-24");
    expect(parsed?.won).toBe(true);
    expect(parsed?.score).toBe(3);
    expect(parsed?.metadata.noHints).toBe(true);
    expect(
      perfectpitchpuzzleGame.decodeNotation(parsed!.notation, 1)?.summaryLabel,
    ).toBe("3/6");
  });

  it("parses hard mode loss and song #1", () => {
    const loss = perfectpitchpuzzleGame.parse(
      "Perfect Pitch Puzzle - Song #1 X/6 in HARD mode - Violin 🎻 🎵 \n⬛🟨⬛⬛🟨⬛🟩⬛\n⬛⬛⬛⬛⬛⬛⬛⬛",
    );
    expect(loss?.puzzleDate).toBe("2023-08-06");
    expect(loss?.won).toBe(false);
    expect(loss?.score).toBe(7);
    expect(loss?.metadata.difficulty).toBe("hard");
    expect(loss?.metadata.instrumentCode).toBe("v");
  });
});
