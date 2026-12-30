import { describe, expect, it } from "vitest";
import { spiredleGame } from "./index.js";

describe("spiredleGame", () => {
  it("parses a winning share text", () => {
    const sample = `Spiredle 2026-12-24

I solved today's Spiredle in 3 guesses!

🟥🟥🟩🟧🟥🟧
🟩🟥🟩🟩🟩🟧
🟩🟩🟩🟩🟩🟩
spiredle.com`;
    const parsed = spiredleGame.parse(sample);
    expect(parsed).not.toBeNull();
    expect(parsed?.gameSlug).toBe("spiredle");
    expect(parsed?.puzzleDate).toBe("2026-12-24");
    expect(parsed?.score).toBe(3);
    expect(parsed?.won).toBe(true);
    expect(parsed?.summaryLabel).toBe("3 guesses");
    expect(parsed?.notation).toBe("spd3w:RRGORO/GRGGGO/GGGGGG");
  });

  it("parses a losing share text", () => {
    const sample = `Spiredle 2026-12-23

I didn't guess today's card. Can you do better?

🟥🟥🟩🟧🟥🟧
🟥🟧🟩🟩🟥🟥
spiredle.com`;
    const parsed = spiredleGame.parse(sample);
    expect(parsed).not.toBeNull();
    expect(parsed?.puzzleDate).toBe("2026-12-23");
    expect(parsed?.score).toBe(2);
    expect(parsed?.won).toBe(false);
    expect(parsed?.summaryLabel).toBe("X (2 guesses)");
    expect(parsed?.notation).toBe("spd2x:RRGORO/ROGGRR");
  });
});
