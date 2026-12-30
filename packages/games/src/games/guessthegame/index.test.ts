import { describe, expect, it } from "vitest";
import { guessthegameGame } from "./index.js";

describe("guessthegameGame", () => {
  it("parses Guess The Game share text and roundtrips notation", () => {
    const sample =
      "#GuessTheGame #1685\n\n🎮 🟥🟨🟩⬜⬜⬜\n\nhttps://GuessThe.Game";
    const parsed = guessthegameGame.parse(sample);
    expect(parsed).not.toBeNull();
    expect(parsed?.puzzleNumber).toBe(1685);
    expect(parsed?.puzzleDate).toBe("2026-12-24");
    expect(parsed?.score).toBe(3);
    expect(parsed?.won).toBe(true);
    expect(parsed?.notation).toBe("gtg3/6:RYGWWW");
    const decoded = guessthegameGame.decodeNotation(parsed!.notation, 1);
    expect(decoded?.summaryLabel).toBe("3/6");
    expect(decoded?.grid).toEqual(["🎮 🟥🟨🟩⬜⬜⬜"]);
  });

  it("handles loss and puzzle #1 epoch date", () => {
    const loss = guessthegameGame.parse(
      "#GuessTheGame #1\n\n🎮 🟥🟥🟥🟥🟥🟥\n\nhttps://GuessThe.Game",
    );
    expect(loss?.puzzleDate).toBe("2022-05-15");
    expect(loss?.won).toBe(false);
    expect(loss?.score).toBe(7);
    expect(loss?.summaryLabel).toBe("X/6");
  });
});
