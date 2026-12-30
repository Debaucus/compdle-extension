import { describe, expect, it } from "vitest";
import { tallyGame } from "./index.js";

describe("tallyGame", () => {
  it("parses solved share with timer", () => {
    const sample =
      "🔟 #Tally #519\n🔴🟢⚪⚪⚪ ⏱️ 1:23\nTry it yourself at: https://www.tally-game.com";
    const parsed = tallyGame.parse(sample);
    expect(parsed).not.toBeNull();
    expect(parsed?.puzzleNumber).toBe(519);
    expect(parsed?.puzzleDate).toBe("2026-12-23");
    expect(parsed?.won).toBe(true);
    expect(parsed?.score).toBe(1);
    expect(parsed?.metadata?.timeSeconds).toBe(83);
    expect(parsed?.notation).toBe("tlW1:83");
    expect(tallyGame.decodeNotation(parsed!.notation, 1)?.summaryLabel).toBe(
      "1 mistake",
    );
  });

  it("parses perfect run without timer and loss run", () => {
    const perfect = tallyGame.parse(
      "🔟 #Tally #1\n🟢⚪⚪⚪⚪\nTry it yourself at: https://www.tally-game.com",
    );
    expect(perfect?.puzzleDate).toBe("2025-07-23");
    expect(perfect?.score).toBe(0);
    expect(perfect?.notation).toBe("tlW0");

    const loss = tallyGame.parse(
      "🔟 #Tally #100\n🔴🔴🔴🔴🔴 ⏱️ 2:05\nTry it yourself at: https://www.tally-game.com",
    );
    expect(loss?.won).toBe(false);
    expect(loss?.score).toBe(5);
    expect(loss?.notation).toBe("tlL5:125");
  });
});
