import { describe, expect, it } from "vitest";
import { morsleGame } from "./index.js";

describe("morsleGame", () => {
  it("parses a winning share text with optional streak line", () => {
    const sample = `Morsle 2026-12-24: 3/6
Streak: 4 (Best: 12)
⬛🟨⬛⬛⬛
🟨🟩⬛🟨⬛
🟩🟩🟩🟩🟩
Can you beat todays Morsle? https://decipher.wiki/morsle`;
    const parsed = morsleGame.parse(sample);
    expect(parsed).not.toBeNull();
    expect(parsed?.gameSlug).toBe("morsle");
    expect(parsed?.puzzleDate).toBe("2026-12-24");
    expect(parsed?.score).toBe(3);
    expect(parsed?.won).toBe(true);
    expect(parsed?.summaryLabel).toBe("3/6");
    expect(parsed?.notation).toBe("mrs3:BYBBB/YGBYB/GGGGG");
  });

  it("parses a losing share text without streak line", () => {
    const sample = `Morsle 2026-12-23: X/6
⬛⬛⬛⬛⬛
⬛🟨⬛⬛⬛
⬛🟨🟨⬛⬛
🟨🟩⬛⬛⬛
🟩🟩🟨⬛⬛
🟩🟩🟩🟨⬛
Can you beat todays Morsle? https://decipher.wiki/morsle`;
    const parsed = morsleGame.parse(sample);
    expect(parsed?.puzzleDate).toBe("2026-12-23");
    expect(parsed?.score).toBe(7);
    expect(parsed?.won).toBe(false);
    expect(parsed?.summaryLabel).toBe("X/6");
  });
});
