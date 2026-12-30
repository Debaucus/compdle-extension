import { describe, expect, it } from "vitest";
import { formatNativeShareText } from "../../nativeShare.js";
import { minigolfleGame } from "./index.js";

describe("minigolfleGame parser", () => {
  it("parses a full share with hole breakdown, stats, and streak", () => {
    const sample = `MINIGOLFLE #450
2 + 3 + 4 = 9 STROKES
TOP 15% / STREAK 4

https://minigolfle.com`;
    const parsed = minigolfleGame.parse(sample);
    expect(parsed).not.toBeNull();
    expect(parsed?.gameSlug).toBe("minigolfle");
    expect(parsed?.puzzleNumber).toBe(450);
    expect(parsed?.puzzleDate).toBe("2026-12-23");
    expect(parsed?.score).toBe(9);
    expect(parsed?.won).toBe(true);
    expect(parsed?.notation).toBe("mg9:2/3/4");

    const decoded = minigolfleGame.decodeNotation(parsed!.notation);
    expect(decoded?.summaryLabel).toBe("9 strokes");
    expect(decoded?.grid).toEqual(["⛳ 2 + 3 + 4 = 9 strokes"]);

    const native = formatNativeShareText({
      gameSlug: "minigolfle",
      puzzleNumber: parsed!.puzzleNumber,
      puzzleDate: parsed!.puzzleDate,
      score: parsed!.score,
      maxScore: parsed!.maxScore,
      won: parsed!.won,
      notation: parsed!.notation,
      notationVersion: 1,
    });
    const reparsed = minigolfleGame.parse(native);
    expect(reparsed?.puzzleNumber).toBe(450);
    expect(reparsed?.score).toBe(9);
    expect(reparsed?.notation).toBe("mg9:2/3/4");
  });

  it("parses a share without hole breakdown", () => {
    const parsed = minigolfleGame.parse("MINIGOLFLE #1\n12 STROKES\n\nhttps://minigolfle.com");
    expect(parsed).not.toBeNull();
    expect(parsed?.puzzleDate).toBe("2025-09-30");
    expect(parsed?.notation).toBe("mg12");
  });

  it("rejects mismatched hole sums and unrelated text", () => {
    expect(
      minigolfleGame.parse("MINIGOLFLE #450\n2 + 3 + 4 = 10 STROKES\nhttps://minigolfle.com"),
    ).toBeNull();
    expect(minigolfleGame.parse("Minigolfle looks fun")).toBeNull();
    expect(minigolfleGame.decodeNotation("mg0")).toBeNull();
  });
});
