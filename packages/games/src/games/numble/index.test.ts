import { describe, expect, it } from "vitest";
import { numbleGame } from "./index.js";

describe("numble (Number Waffle) parser", () => {
  it("parses Number Waffle share text and roundtrips notation", () => {
    const sample =
      "#numble150 4/5\n🟩🟩🟩🟩🟩🟩🟩\n🟩⬜🟩⬜🟩⬜🟩\n🟩🟩🟩⭐🟩🟩🟩\n🟩⬜🟩⬜🟩⬜🟩\n🟩🟩🟩🟩🟩🟩🟩\nwafflegame.net/numberwaffle";
    const parsed = numbleGame.parse(sample);
    expect(parsed).not.toBeNull();
    expect(parsed?.puzzleNumber).toBe(150);
    expect(parsed?.score).toBe(4);
    expect(parsed?.won).toBe(true);
    expect(numbleGame.decodeNotation(parsed!.notation)?.summaryLabel).toBe("4/5 ⭐");
  });
});
