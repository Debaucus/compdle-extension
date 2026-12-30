import { describe, expect, it } from "vitest";
import { formatNativeShareText } from "../../nativeShare.js";
import { colorfleGame } from "./index.js";

describe("colorfleGame parser", () => {
  it("parses a Colorfle share and roundtrips notation and native share", () => {
    const sample = `Colorfle 1668 3/6 
⬜🟨⬜
🟨🟩⬜
🟩🟩🟩
My average color accuracy was 92.4%!`;
    const parsed = colorfleGame.parse(sample);
    expect(parsed).not.toBeNull();
    expect(parsed?.gameSlug).toBe("colorfle");
    expect(parsed?.puzzleNumber).toBe(1668);
    expect(parsed?.puzzleDate).toBe("2026-11-18");
    expect(parsed?.score).toBe(3);
    expect(parsed?.won).toBe(true);
    expect(parsed?.notation).toBe("cf3n:WYW/YGW/GGG");

    const native = formatNativeShareText({
      gameSlug: "colorfle",
      puzzleNumber: parsed!.puzzleNumber,
      puzzleDate: parsed!.puzzleDate,
      score: parsed!.score,
      maxScore: parsed!.maxScore,
      won: parsed!.won,
      notation: parsed!.notation,
      notationVersion: 1,
    });
    const reparsed = colorfleGame.parse(native);
    expect(reparsed?.puzzleNumber).toBe(1668);
    expect(reparsed?.notation).toBe("cf3n:WYW/YGW/GGG");
  });

  it("handles Hard mode losses and rejects unrelated text", () => {
    const parsed = colorfleGame.parse(
      `Colorfle 10 (Hard mode) X/6\n⬜⬜⬜⬜\nMy closest guess had a color accuracy of 81%!`,
    );
    expect(parsed?.won).toBe(false);
    expect(parsed?.metadata.hardMode).toBe(true);
    expect(parsed?.notation).toBe("cfXh:WWWW");
    expect(colorfleGame.parse("Colorfle is fun")).toBeNull();
    expect(colorfleGame.decodeNotation("cf7n")).toBeNull();
  });
});
