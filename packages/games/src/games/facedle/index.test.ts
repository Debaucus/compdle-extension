import { describe, expect, it } from "vitest";
import { getPuzzleNumberForDate } from "../../normalize.js";
import { facedleGame } from "./index.js";

describe("facedleGame", () => {
  it("parses a winning share text", () => {
    const sample = `Facedle #1690
🤩🟥⬛🟩⬜️⬜️⬜️
https://facedle.app`;
    const parsed = facedleGame.parse(sample);
    expect(parsed).not.toBeNull();
    expect(parsed?.gameSlug).toBe("facedle");
    expect(parsed?.puzzleNumber).toBe(1690);
    expect(parsed?.puzzleDate).toBe("2026-12-24");
    expect(parsed?.score).toBe(3);
    expect(parsed?.won).toBe(true);
    expect(parsed?.summaryLabel).toBe("3/6");
    expect(parsed?.notation).toBe("fcd3:RBGWWW");
  });

  it("parses a losing high-contrast share text", () => {
    const sample = `Facedle #1
😖🟦⬛🟦🟦⬛🟦
https://facedle.app`;
    const parsed = facedleGame.parse(sample);
    expect(parsed).not.toBeNull();
    expect(parsed?.puzzleNumber).toBe(1);
    expect(parsed?.puzzleDate).toBe("2022-05-10");
    expect(parsed?.score).toBe(7);
    expect(parsed?.won).toBe(false);
    expect(parsed?.summaryLabel).toBe("X/6");
    expect(parsed?.notation).toBe("fcdX:RBRRBR");
  });

  it("computes puzzle #1 on 2022-05-10", () => {
    expect(getPuzzleNumberForDate(facedleGame.epochDate, "2022-05-10")).toBe(1);
  });
});
