import { describe, expect, it } from "vitest";
import { getPuzzleNumberForDate } from "../../normalize.js";
import { squirdleGame } from "./index.js";

describe("squirdleGame", () => {
  it("parses a winning daily share text", () => {
    const sample = `Squirdle Daily 1808 - 3/8
🟦✅🔽🟨✅
🟦✅🔼✅✅
✅✅✅✅✅`;
    const parsed = squirdleGame.parse(sample);
    expect(parsed).not.toBeNull();
    expect(parsed?.gameSlug).toBe("squirdle");
    expect(parsed?.puzzleNumber).toBe(1808);
    expect(parsed?.puzzleDate).toBe("2026-12-24");
    expect(parsed?.score).toBe(3);
    expect(parsed?.won).toBe(true);
    expect(parsed?.summaryLabel).toBe("3/8");
    expect(parsed?.notation).toBe("sqd3m8:BGDYG/BGUGG/GGGGG");
  });

  it("parses a loss with optional trailing Pokémon names", () => {
    const sample = `Squirdle Daily 418 - X/8
🟦❌🔼❌❌ Bulbasaur
🟦🟨🔽🔼🔽 Charizard`;
    const parsed = squirdleGame.parse(sample);
    expect(parsed).not.toBeNull();
    expect(parsed?.puzzleNumber).toBe(418);
    expect(parsed?.puzzleDate).toBe("2023-03-05");
    expect(parsed?.score).toBe(9);
    expect(parsed?.won).toBe(false);
    expect(parsed?.notation).toBe("sqdXm8:BRURR/BYDUD");
  });

  it("matches live daily.json epoch on 2022-01-12 (#1) and 2026-12-24 (#1808)", () => {
    expect(getPuzzleNumberForDate(squirdleGame.epochDate, "2022-01-12")).toBe(1);
    expect(getPuzzleNumberForDate(squirdleGame.epochDate, "2026-12-24")).toBe(1808);
  });
});
