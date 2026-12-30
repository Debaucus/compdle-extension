import { describe, expect, it } from "vitest";
import { celtixGame } from "./index.js";

describe("celtixGame", () => {
  it("parses Celtix share text", () => {
    const sample =
      "I completed #Celtix 929 using 12 walls.\n\nhttp://www.andrewt.net/puzzles/celtix?p=929";
    const parsed = celtixGame.parse(sample);
    expect(parsed).not.toBeNull();
    expect(parsed?.puzzleNumber).toBe(929);
    expect(parsed?.puzzleDate).toBe("2026-12-24");
    expect(parsed?.won).toBe(true);
    expect(parsed?.score).toBe(12);
    expect(parsed?.notation).toBe("clx12");
    expect(celtixGame.decodeNotation(parsed!.notation, 1)?.summaryLabel).toBe(
      "12 walls",
    );
  });

  it("parses puzzle #1 and singular wall", () => {
    const p1 = celtixGame.parse("I completed #Celtix 1 using 1 wall.");
    expect(p1?.puzzleDate).toBe("2024-06-09");
    expect(p1?.score).toBe(1);
    expect(p1?.summaryLabel).toBe("1 wall");
  });
});
