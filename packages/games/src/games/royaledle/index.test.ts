import { describe, expect, it } from "vitest";
import { compareGameScores } from "../../registry.js";
import { royaledleGame } from "./index.js";

describe("royaledleGame", () => {
  it("parses a daily multi-mode share text", () => {
    const sample = `My #Royaledle results for today:

Classic mode: 3 tries 👌
Pixel mode: 1 try 🎯
Emoji mode: 2 tries 😎
Description mode: 0 tries ❌

https://royaledle.com`;
    const parsed = royaledleGame.parse(sample, { fallbackDate: "2026-12-24" });
    expect(parsed).not.toBeNull();
    expect(parsed?.gameSlug).toBe("royaledle");
    expect(parsed?.puzzleDate).toBe("2026-12-24");
    expect(parsed?.score).toBe(3);
    expect(parsed?.won).toBe(true);
    expect(parsed?.summaryLabel).toBe("3/4 (6 tries)");
    expect(parsed?.notation).toBe("ryd3/4:c3wp1we2wd0x");
  });

  it("parses a perfect 4/4 run with 4+ try flame emoji", () => {
    const sample = `My #Royaledle results for today:

Classic mode: 5 tries 🔥
Pixel mode: 2 tries 😎
Emoji mode: 1 try 🎯
Description mode: 3 tries 👌

https://royaledle.com`;
    const parsed = royaledleGame.parse(sample, { fallbackDate: "2026-12-24" });
    expect(parsed).not.toBeNull();
    expect(parsed?.score).toBe(4);
    expect(parsed?.summaryLabel).toBe("4/4 (11 tries)");
    expect(parsed?.notation).toBe("ryd4/4:c5wp2we1wd3w");
  });

  it("ranks more completed modes higher and tie-breaks by fewer total tries", () => {
    expect(
      compareGameScores(
        "royaledle",
        { score: 4, won: true, notation: "ryd4/4:c5wp2we1wd3w" },
        { score: 3, won: true, notation: "ryd3/4:c1wp1we1wd0x" },
      ),
    ).toBeLessThan(0);
    expect(
      compareGameScores(
        "royaledle",
        { score: 3, won: true, notation: "ryd3/4:c1wp2we2wd0x" },
        { score: 3, won: true, notation: "ryd3/4:c4wp2we3wd0x" },
      ),
    ).toBeLessThan(0);
  });
});
