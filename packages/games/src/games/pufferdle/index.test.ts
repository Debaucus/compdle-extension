import { describe, expect, it } from "vitest";
import { getPuzzleNumberForDate } from "../../normalize.js";
import { pufferdleGame } from "./index.js";

describe("pufferdleGame", () => {
  it("parses a winning hard-mode share text with fishing badges", () => {
    const sample = `Pufferdle #1228 3/6*
🎣👑⭐
⬛🟨🟩⬛⬛
🟨🟩🟩🟨⬛
🟩🟩🟩🟩🟩
https://pufferdle.com/`;
    const parsed = pufferdleGame.parse(sample);
    expect(parsed).not.toBeNull();
    expect(parsed?.gameSlug).toBe("pufferdle");
    expect(parsed?.puzzleNumber).toBe(1228);
    expect(parsed?.puzzleDate).toBe("2026-12-24");
    expect(parsed?.score).toBe(3);
    expect(parsed?.won).toBe(true);
    expect(parsed?.summaryLabel).toBe("3/6*");
    expect(parsed?.notation).toBe("pfd3hctp:BYGBB/YGGYB/GGGGG");
  });

  it("parses a losing share text with no badges", () => {
    const sample = `Pufferdle #1 X/6
⬛⬛🟨⬛⬛
⬛🟨⬛⬛⬛
⬛🟨🟨⬛⬛
⬛🟩⬛⬛⬛
⬛🟩🟨⬛⬛
⬛🟩🟩⬛⬛
https://pufferdle.com/`;
    const parsed = pufferdleGame.parse(sample);
    expect(parsed).not.toBeNull();
    expect(parsed?.puzzleNumber).toBe(1);
    expect(parsed?.puzzleDate).toBe("2023-08-15");
    expect(parsed?.score).toBe(7);
    expect(parsed?.won).toBe(false);
    expect(parsed?.notation).toBe("pfdX:BBYBB/BYBBB/BYYBB/BGBBB/BGYBB/BGGBB");
  });

  it("computes puzzle #1 on 2023-08-15", () => {
    expect(getPuzzleNumberForDate(pufferdleGame.epochDate, "2023-08-15")).toBe(1);
  });
});
