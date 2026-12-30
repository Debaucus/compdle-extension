import { describe, expect, it } from "vitest";
import { satleGame } from "./index.js";

describe("satle parser", () => {
  it("parses winning Satle share text and roundtrips notation", () => {
    const sample = "🛰Satle #474 4/6\n🟥🟥🟥🟩⬜⬜\n🔥 5 wins in a row\nhttps://satle.ca/s";
    const parsed = satleGame.parse(sample);
    expect(parsed).not.toBeNull();
    expect(parsed?.puzzleNumber).toBe(474);
    expect(parsed?.puzzleDate).toBe("2026-11-18");
    expect(parsed?.score).toBe(4);
    expect(parsed?.won).toBe(true);
    expect(parsed?.notation).toBe("st4:RRRGWW");
    expect(satleGame.decodeNotation(parsed!.notation)?.grid).toEqual(["🟥🟥🟥🟩⬜⬜"]);
  });

  it("detects Satle loss even when header prints 6/6", () => {
    const sample = "🛰Satle #474 6/6\n🟥🟥⬛🟥🟥🟥\nhttps://satle.ca/s";
    const parsed = satleGame.parse(sample);
    expect(parsed).not.toBeNull();
    expect(parsed?.won).toBe(false);
    expect(parsed?.score).toBe(7);
    expect(parsed?.summaryLabel).toBe("X/6");
    expect(parsed?.notation).toBe("stX:RRKRRR");
  });
});
