import { describe, expect, it } from "vitest";
import { formatNativeShareText } from "../../nativeShare.js";
import { matleGame } from "./index.js";

describe("matleGame parser", () => {
  it("parses a Matle share and roundtrips notation and native share", () => {
    const sample = `I solved MATLE #628 in 3/5 attempts! ♟️
🟩🟨⬛🟩⬛
https://www.matle.io`;
    const parsed = matleGame.parse(sample);
    expect(parsed).not.toBeNull();
    expect(parsed?.gameSlug).toBe("matle");
    expect(parsed?.puzzleNumber).toBe(628);
    expect(parsed?.puzzleDate).toBe("2026-11-18");
    expect(parsed?.score).toBe(3);
    expect(parsed?.maxScore).toBe(5);
    expect(parsed?.won).toBe(true);
    expect(parsed?.notation).toBe("mt3/5:GYBGB");

    const native = formatNativeShareText({
      gameSlug: "matle",
      puzzleNumber: parsed!.puzzleNumber,
      puzzleDate: parsed!.puzzleDate,
      score: parsed!.score,
      maxScore: parsed!.maxScore,
      won: parsed!.won,
      notation: parsed!.notation,
      notationVersion: 1,
    });
    const reparsed = matleGame.parse(native);
    expect(reparsed?.puzzleNumber).toBe(628);
    expect(reparsed?.notation).toBe("mt3/5:GYBGB");
  });

  it("handles a loss share", () => {
    const parsed = matleGame.parse(`MATLE #10 X/5\n⬛⬛⬛⬛⬛\nhttps://www.matle.io`);
    expect(parsed?.won).toBe(false);
    expect(parsed?.summaryLabel).toBe("X/5");
  });

  it("rejects unrelated text and invalid notation", () => {
    expect(matleGame.parse("Matle is a chess puzzle")).toBeNull();
    expect(matleGame.decodeNotation("mt6/5")).toBeNull();
  });
});
