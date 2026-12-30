import { describe, expect, it } from "vitest";
import { dothopperGame } from "./index.js";

describe("dothopper parser", () => {
  it("parses Dot Hopper share text and roundtrips notation", () => {
    const sample =
      "I got Genius. Can you?\nDot Hopper — Nov 18, 2026\n🔵\nPro mode — no Undo\nTries: 2\nhttps://dothopper.com/?ref=share#/play/142";
    const parsed = dothopperGame.parse(sample);
    expect(parsed).not.toBeNull();
    expect(parsed?.puzzleDate).toBe("2026-11-18");
    expect(parsed?.puzzleNumber).toBe(142);
    expect(parsed?.score).toBe(1);
    expect(parsed?.won).toBe(true);
    expect(parsed?.notation).toBe("dhp1pt2:B");
    expect(dothopperGame.decodeNotation(parsed!.notation)?.grid).toEqual(["🔵"]);
  });

  it("parses multi-color leftover pegs", () => {
    const sample = "I got Clever. Can you beat it?\nDot Hopper — Nov 18, 2026\n🔵🔵\n🟣\nhttps://dothopper.com/?ref=share";
    const parsed = dothopperGame.parse(sample);
    expect(parsed).not.toBeNull();
    expect(parsed?.score).toBe(3);
    expect(parsed?.won).toBe(false);
    expect(parsed?.notation).toBe("dhp3:BB/P");
  });
});
