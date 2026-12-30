import { describe, expect, it } from "vitest";
import { formatNativeShareText } from "../../nativeShare.js";
import { sudokerGame } from "./index.js";

describe("sudokerGame parser", () => {
  it("parses a Sudoker share and roundtrips notation and native share", () => {
    const sample = `My Sudoker run - 92.45% 
♠️♥️♦️♣️♠️
♥️♦️♣️♠️♥️
Try it at https://sudoker.io?seed=daily-2026-11-18`;
    const parsed = sudokerGame.parse(sample);
    expect(parsed).not.toBeNull();
    expect(parsed?.gameSlug).toBe("sudoker");
    expect(parsed?.puzzleDate).toBe("2026-11-18");
    expect(parsed?.score).toBe(92.45);
    expect(parsed?.won).toBe(true);
    expect(parsed?.notation).toBe("sk9245");

    const native = formatNativeShareText({
      gameSlug: "sudoker",
      puzzleNumber: parsed!.puzzleNumber,
      puzzleDate: parsed!.puzzleDate,
      score: parsed!.score,
      maxScore: parsed!.maxScore,
      won: parsed!.won,
      notation: parsed!.notation,
      notationVersion: 1,
    });
    const reparsed = sudokerGame.parse(native, { fallbackDate: "2026-11-18" });
    expect(reparsed?.score).toBe(92.45);
    expect(reparsed?.notation).toBe("sk9245");
  });

  it("rejects unrelated text and invalid notation", () => {
    expect(sudokerGame.parse("Sudoker is neat")).toBeNull();
    expect(sudokerGame.decodeNotation("sk10001")).toBeNull();
  });
});
