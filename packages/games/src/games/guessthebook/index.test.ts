import { describe, expect, it } from "vitest";
import { getPuzzleNumberForDate } from "../../normalize.js";
import { guessthebookGame } from "./index.js";

describe("guessthebookGame", () => {
  it("parses a winning share text", () => {
    const sample = `#GuessTheBook #1250

📕 🟥🟨🟩⬜⬜⬜

https://GuessTheBook.app`;
    const parsed = guessthebookGame.parse(sample);
    expect(parsed).not.toBeNull();
    expect(parsed?.gameSlug).toBe("guessthebook");
    expect(parsed?.puzzleNumber).toBe(1250);
    expect(parsed?.puzzleDate).toBe("2026-12-24");
    expect(parsed?.score).toBe(3);
    expect(parsed?.won).toBe(true);
    expect(parsed?.summaryLabel).toBe("3/6");
    expect(parsed?.notation).toBe("gtb3/6:RYGWWW");
  });

  it("parses a losing share text and computes puzzle #1", () => {
    const sample = `#GuessTheBook #1

📕 🟥🟥🟨🟥🟥🟥

https://GuessTheBook.app`;
    const parsed = guessthebookGame.parse(sample);
    expect(parsed?.puzzleDate).toBe("2023-07-24");
    expect(parsed?.score).toBe(7);
    expect(parsed?.won).toBe(false);
    expect(parsed?.notation).toBe("gtbX/6:RRYRRR");
    expect(getPuzzleNumberForDate(guessthebookGame.epochDate, "2023-07-24")).toBe(1);
  });
});
