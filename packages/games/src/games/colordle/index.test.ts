import { describe, expect, it } from "vitest";
import { formatNativeShareText } from "../../nativeShare.js";
import { colordleGame } from "./index.js";

describe("colordleGame parser", () => {
  it("parses a Colordle share and roundtrips notation and native share", () => {
    const sample = `Colordle 1723: 
 I got the color in 4! 
 https://colordle.ryantanen.com`;
    const parsed = colordleGame.parse(sample);
    expect(parsed).not.toBeNull();
    expect(parsed?.gameSlug).toBe("colordle");
    expect(parsed?.puzzleNumber).toBe(1723);
    expect(parsed?.puzzleDate).toBe("2026-11-18");
    expect(parsed?.score).toBe(4);
    expect(parsed?.won).toBe(true);
    expect(parsed?.notation).toBe("cd4");

    const native = formatNativeShareText({
      gameSlug: "colordle",
      puzzleNumber: parsed!.puzzleNumber,
      puzzleDate: parsed!.puzzleDate,
      score: parsed!.score,
      maxScore: parsed!.maxScore,
      won: parsed!.won,
      notation: parsed!.notation,
      notationVersion: 1,
    });
    const reparsed = colordleGame.parse(native);
    expect(reparsed?.puzzleNumber).toBe(1723);
    expect(reparsed?.score).toBe(4);
    expect(reparsed?.notation).toBe("cd4");
  });

  it("rejects unrelated text and invalid notation", () => {
    expect(colordleGame.parse("Colordle is a color game")).toBeNull();
    expect(colordleGame.decodeNotation("cd0")).toBeNull();
  });
});
