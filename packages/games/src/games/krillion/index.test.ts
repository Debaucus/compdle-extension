import { describe, expect, it } from "vitest";
import { krillionGame } from "./index.js";

describe("krillionGame parser", () => {
  it("parses a krillion.io share with emoji tiers and point score", () => {
    const sample = `Krillion #126 🦐
310

🦑🫧🦑⬛🦑🦑🦑`;

    const parsed = krillionGame.parse(sample);
    expect(parsed).not.toBeNull();
    expect(parsed?.gameSlug).toBe("krillion");
    expect(parsed?.puzzleNumber).toBe(126);
    expect(parsed?.puzzleDate).toBe("2026-11-18");
    expect(parsed?.score).toBe(310);
    expect(parsed?.won).toBe(true);
    expect(parsed?.summaryLabel).toBe("310 pts");
    expect(parsed?.grid).toEqual(["🦑🫧🦑⬛🦑🦑🦑"]);
  });

  it("parses a Krillion Daily Dive share with explicit depth", () => {
    const sample = `Krillion Daily Dive #142
Depth: 5,200m
🟩🟦🟪🟥🟦🟪🟥`;

    const parsed = krillionGame.parse(sample);
    expect(parsed).not.toBeNull();
    expect(parsed?.gameSlug).toBe("krillion");
    expect(parsed?.puzzleNumber).toBe(142);
    expect(parsed?.score).toBe(5200);
    expect(parsed?.won).toBe(true);
    expect(parsed?.summaryLabel).toBe("5,200m");
  });

  it("parses a compact Krillion share using tier fallback depth", () => {
    const sample = `Krillion #88
⬜🟩🟦🟪🟥🤡⬛`;

    const parsed = krillionGame.parse(sample);
    expect(parsed).not.toBeNull();
    expect(parsed?.puzzleNumber).toBe(88);
    expect(parsed?.score).toBe(3000);
    expect(parsed?.won).toBe(true);
  });

  it("parses single-line live krillion.io daily shares", () => {
    const sample = "Krillion #126 🦐 310 🦑🫧🦑⬛🦑🦑🦑 https://krillion.io";

    const parsed = krillionGame.parse(sample);
    expect(parsed).not.toBeNull();
    expect(parsed?.puzzleNumber).toBe(126);
    expect(parsed?.puzzleDate).toBe("2026-11-18");
    expect(parsed?.score).toBe(310);
    expect(parsed?.won).toBe(true);
    expect(parsed?.summaryLabel).toBe("310 pts");
    expect(parsed?.grid).toEqual(["🦑🫧🦑⬛🦑🦑🦑"]);
    expect(parsed?.notation).toBe("p310/700:QUQKQQQ");
  });

  it("rejects Krillion Shuffle and Unlimited (∞) shares", () => {
    expect(
      krillionGame.parse("Krillion Shuffle ∞ 🦐 280 🦑🫧🦑⬛🦑🦑🦑 https://krillion.io"),
    ).toBeNull();
    expect(
      krillionGame.parse("Krillion ∞ #42 🦐 310 🦑🫧🦑⬛🦑🦑🦑 https://krillion.io"),
    ).toBeNull();
  });
});
