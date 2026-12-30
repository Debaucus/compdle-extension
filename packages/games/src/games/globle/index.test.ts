import { describe, expect, it } from "vitest";
import { globleGame } from "./index.js";

describe("globleGame parser", () => {
  it("parses a Globle share using today's guesses and ignoring Avg. Guesses", () => {
    const sample = `🌎 Nov 18, 2026 🌍
🔥 1 | Avg. Guesses: 14
⬜🟨⬜⬜⬜🟨🟥🟧
🟥🟥🟩 = 11

https://globle-game.com
#globle`;

    const parsed = globleGame.parse(sample);
    expect(parsed).not.toBeNull();
    expect(parsed?.gameSlug).toBe("globle");
    expect(parsed?.puzzleDate).toBe("2026-11-18");
    expect(parsed?.score).toBe(11);
    expect(parsed?.won).toBe(true);
    expect(parsed?.summaryLabel).toBe("11");
    expect(parsed?.grid).toEqual(["⬜🟨⬜⬜⬜🟨🟥🟧", "🟥🟥🟩"]);
  });

  it("handles a 1-guess Globle win", () => {
    const sample = `🌎 Nov 18, 2026 🌍
🔥 3 | Avg. Guesses: 9
🟩 = 1

https://globle-game.com
#globle`;

    const parsed = globleGame.parse(sample);
    expect(parsed).not.toBeNull();
    expect(parsed?.score).toBe(1);
    expect(parsed?.summaryLabel).toBe("1");
    expect(parsed?.grid).toEqual(["🟩"]);
  });

  it("supports Rainbow Mode purple squares (🟪) and give-up shares (= X)", () => {
    const rainbow = `🌎 Nov 18, 2026 🌍
🔥 2 | Avg. Guesses: 8
🟦🟪🟥🟧🟨🟩 = 6

https://globle-game.com
#globle`;

    const parsedRainbow = globleGame.parse(rainbow);
    expect(parsedRainbow).not.toBeNull();
    expect(parsedRainbow?.won).toBe(true);
    expect(parsedRainbow?.score).toBe(6);
    expect(parsedRainbow?.notation).toBe("6:BPROYG");
    expect(globleGame.decodeNotation("6:BPROYG")?.grid).toEqual(["🟦🟪🟥🟧🟨🟩"]);

    const giveUp = `🌎 Nov 18, 2026 🌍
🔥 0 | Avg. Guesses: 10
⬜🟨🟧🟥 = X

https://globle-game.com
#globle`;

    const parsedLoss = globleGame.parse(giveUp);
    expect(parsedLoss).not.toBeNull();
    expect(parsedLoss?.won).toBe(false);
    expect(parsedLoss?.score).toBe(4);
    expect(parsedLoss?.summaryLabel).toBe("X (4)");
    expect(parsedLoss?.notation).toBe("4X:WYOR");
  });
});
