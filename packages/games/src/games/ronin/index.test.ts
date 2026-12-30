import { describe, expect, it } from "vitest";
import { formatNativeShareText } from "../../nativeShare.js";
import { roninGame } from "./index.js";

describe("roninGame parser", () => {
  it("parses a Ronin completion share and roundtrips notation and native share", () => {
    const sample = `I completed #Ronin #693 https://www.andrewt.net/puzzles/ronin`;
    const parsed = roninGame.parse(sample);
    expect(parsed).not.toBeNull();
    expect(parsed?.gameSlug).toBe("ronin");
    expect(parsed?.puzzleNumber).toBe(693);
    expect(parsed?.puzzleDate).toBe("2026-11-18");
    expect(parsed?.won).toBe(true);
    expect(parsed?.notation).toBe("rn1");

    const native = formatNativeShareText({
      gameSlug: "ronin",
      puzzleNumber: parsed!.puzzleNumber,
      puzzleDate: parsed!.puzzleDate,
      score: parsed!.score,
      maxScore: parsed!.maxScore,
      won: parsed!.won,
      notation: parsed!.notation,
      notationVersion: 1,
    });
    const reparsed = roninGame.parse(native);
    expect(reparsed?.puzzleNumber).toBe(693);
    expect(reparsed?.notation).toBe("rn1");
  });

  it("handles archive query link and rejects unrelated text", () => {
    expect(
      roninGame.parse("I completed #Ronin #1 https://www.andrewt.net/puzzles/ronin?p=1")?.puzzleDate,
    ).toBe("2024-12-26");
    expect(roninGame.parse("Playing Ronin tonight")).toBeNull();
    expect(roninGame.decodeNotation("rn0")).toBeNull();
  });
});
