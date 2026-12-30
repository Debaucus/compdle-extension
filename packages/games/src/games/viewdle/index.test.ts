import { describe, expect, it } from "vitest";
import { viewdleGame } from "./index.js";

describe("viewdle parser", () => {
  it("parses Viewdle share text and roundtrips notation", () => {
    const sample =
      "Viewdle 11/18/2026\n🔥 Streak: 4\n3/6 (Clues: 1)\n🟥🟨🟩\nhttps://viewdle.org";
    const parsed = viewdleGame.parse(sample);
    expect(parsed).not.toBeNull();
    expect(parsed?.puzzleDate).toBe("2026-11-18");
    expect(parsed?.score).toBe(3);
    expect(parsed?.won).toBe(true);
    expect(parsed?.notation).toBe("vw3c1:RYG");
    expect(viewdleGame.decodeNotation(parsed!.notation)?.grid).toEqual(["🟥🟨🟩"]);
  });

  it("parses Viewdle loss when no green square is present", () => {
    const sample = "Viewdle 11/18/2026\n🔥 Streak: 0\n6/6 (Clues: 2)\n🟥🟧🟨⬜🟧🟥\nhttps://viewdle.org";
    const parsed = viewdleGame.parse(sample);
    expect(parsed).not.toBeNull();
    expect(parsed?.won).toBe(false);
    expect(parsed?.score).toBe(7);
    expect(parsed?.notation).toBe("vwXc2:ROYWOR");
  });
});
