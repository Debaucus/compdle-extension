import { describe, expect, it } from "vitest";
import { seadleGame } from "./index.js";

describe("seadle parser", () => {
  it("parses Seadle share text and roundtrips notation", () => {
    const sample = "Seadle #331 - 4 guesses\n\n⬜🟨🟧🟩\n\nhttps://seadle.muhashi.com/";
    const parsed = seadleGame.parse(sample);
    expect(parsed).not.toBeNull();
    expect(parsed?.puzzleNumber).toBe(331);
    expect(parsed?.puzzleDate).toBe("2026-11-18");
    expect(parsed?.score).toBe(4);
    expect(parsed?.won).toBe(true);
    expect(parsed?.notation).toBe("sd4:WYOG");
    expect(seadleGame.decodeNotation(parsed!.notation)?.grid).toEqual(["⬜🟨🟧🟩"]);
  });
});
