import { describe, expect, it } from "vitest";
import { compareGameScores } from "../../registry.js";
import { pikadokuGame } from "./index.js";

describe("pikadokuGame", () => {
  it("parses a winning 9/9 share text", () => {
    const sample = `Pikadoku 2026-12-24
🟩🟩🟩
🟩🟩🟩
🟩🟩🟩
LIVES LEFT: 4/6

pikadoku.dentotino.com`;
    const parsed = pikadokuGame.parse(sample);
    expect(parsed).not.toBeNull();
    expect(parsed?.gameSlug).toBe("pikadoku");
    expect(parsed?.puzzleDate).toBe("2026-12-24");
    expect(parsed?.score).toBe(9);
    expect(parsed?.won).toBe(true);
    expect(parsed?.summaryLabel).toBe("9/9 (4/6 lives)");
    expect(parsed?.notation).toBe("pkd9l4:GGG/GGG/GGG");
  });

  it("parses a partial loss share text", () => {
    const sample = `Pikadoku 2026-12-23
🟩⬜🟩
🟩🟩⬜
⬜🟩🟩
LIVES LEFT: 0/6

pikadoku.dentotino.com`;
    const parsed = pikadokuGame.parse(sample);
    expect(parsed).not.toBeNull();
    expect(parsed?.score).toBe(6);
    expect(parsed?.won).toBe(false);
    expect(parsed?.summaryLabel).toBe("6/9 (0/6 lives)");
    expect(parsed?.notation).toBe("pkd6l0:GWG/GGW/WGG");
  });

  it("tie-breaks equal grids by lives remaining", () => {
    expect(
      compareGameScores(
        "pikadoku",
        { score: 9, won: true, notation: "pkd9l5:GGG/GGG/GGG" },
        { score: 9, won: true, notation: "pkd9l2:GGG/GGG/GGG" },
      ),
    ).toBeLessThan(0);
  });
});
