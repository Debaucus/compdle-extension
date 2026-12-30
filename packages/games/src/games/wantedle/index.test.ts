import { describe, expect, it } from "vitest";
import { formatNativeShareText } from "../../nativeShare.js";
import { wantedleGame } from "./index.js";

describe("wantedleGame parser", () => {
  it("parses a daily share with difficulty, grade, time, percentile, and streak", () => {
    const sample = `WANTEDLE #478 - Medium
S - 4.2s - Top 12%
5 days in a row

👀
https://wantedle.com`;
    const parsed = wantedleGame.parse(sample);
    expect(parsed).not.toBeNull();
    expect(parsed?.gameSlug).toBe("wantedle");
    expect(parsed?.puzzleNumber).toBe(478);
    expect(parsed?.puzzleDate).toBe("2026-12-23");
    expect(parsed?.score).toBe(4.2);
    expect(parsed?.won).toBe(true);
    expect(parsed?.notation).toBe("wd42:m");

    const native = formatNativeShareText({
      gameSlug: "wantedle",
      puzzleNumber: parsed!.puzzleNumber,
      puzzleDate: parsed!.puzzleDate,
      score: parsed!.score,
      maxScore: parsed!.maxScore,
      won: parsed!.won,
      notation: parsed!.notation,
      notationVersion: 1,
    });
    const reparsed = wantedleGame.parse(native);
    expect(reparsed?.puzzleNumber).toBe(478);
    expect(reparsed?.score).toBe(4.2);
    expect(reparsed?.notation).toBe("wd42:m");
  });

  it("handles launch day #1 and impossible difficulty", () => {
    const parsed = wantedleGame.parse(
      `WANTEDLE #1 - Impossible\nA+ - 12.8s - Best today\n\n?\n\nhttps://wantedle.com`,
    );
    expect(parsed?.puzzleDate).toBe("2025-09-02");
    expect(parsed?.notation).toBe("wd128:i");
  });

  it("rejects unrelated text and invalid notation", () => {
    expect(wantedleGame.parse("Wantedle is a fun emoji game")).toBeNull();
    expect(wantedleGame.decodeNotation("wd0")).toBeNull();
  });
});
