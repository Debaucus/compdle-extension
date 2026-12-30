import { describe, expect, it } from "vitest";
import { getPuzzleNumberForDate } from "../../normalize.js";
import { mirrormirrorGame } from "./index.js";

describe("mirrormirrorGame", () => {
  it("parses a daily share text", () => {
    const sample = `🪞 MIRROR MIRROR 🪞 #75
Score: 94.2%
https://mirrormirrorgame.com`;
    const parsed = mirrormirrorGame.parse(sample);
    expect(parsed).not.toBeNull();
    expect(parsed?.gameSlug).toBe("mirrormirror");
    expect(parsed?.puzzleNumber).toBe(75);
    expect(parsed?.puzzleDate).toBe("2026-12-24");
    expect(parsed?.score).toBe(94.2);
    expect(parsed?.won).toBe(true);
    expect(parsed?.summaryLabel).toBe("94.2%");
    expect(parsed?.notation).toBe("mrm942");
  });

  it("parses a perfect 100.0% score and computes puzzle #1", () => {
    const sample = `🪞 MIRROR MIRROR 🪞 #1
Score: 100.0%
https://mirrormirrorgame.com`;
    const parsed = mirrormirrorGame.parse(sample);
    expect(parsed?.puzzleDate).toBe("2026-10-11");
    expect(parsed?.score).toBe(100);
    expect(parsed?.summaryLabel).toBe("100.0%");
    expect(parsed?.notation).toBe("mrm1000");
    expect(getPuzzleNumberForDate(mirrormirrorGame.epochDate, "2026-10-11")).toBe(1);
  });
});
