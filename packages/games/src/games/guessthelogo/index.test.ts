import { describe, expect, it } from "vitest";
import { getPuzzleNumberForDate } from "../../normalize.js";
import { guessthelogoGame } from "./index.js";

describe("guessthelogoGame", () => {
  it("parses a winning share text", () => {
    const sample = `#GuessTheLogo #829

® 🟥🟨🟩⬜⬜

https://GuessTheLogo.wtf`;
    const parsed = guessthelogoGame.parse(sample);
    expect(parsed).not.toBeNull();
    expect(parsed?.gameSlug).toBe("guessthelogo");
    expect(parsed?.puzzleNumber).toBe(829);
    expect(parsed?.puzzleDate).toBe("2026-12-24");
    expect(parsed?.score).toBe(3);
    expect(parsed?.won).toBe(true);
    expect(parsed?.summaryLabel).toBe("3/5");
    expect(parsed?.notation).toBe("gtl3/5:RYGWW");
  });

  it("parses a losing share text and computes puzzle #1", () => {
    const sample = `#GuessTheLogo #1

® 🟥🟥🟨🟥🟥

https://GuessTheLogo.wtf`;
    const parsed = guessthelogoGame.parse(sample);
    expect(parsed?.puzzleDate).toBe("2024-09-17");
    expect(parsed?.score).toBe(6);
    expect(parsed?.won).toBe(false);
    expect(parsed?.notation).toBe("gtlX/5:RRYRR");
    expect(getPuzzleNumberForDate(guessthelogoGame.epochDate, "2024-09-17")).toBe(1);
  });
});
