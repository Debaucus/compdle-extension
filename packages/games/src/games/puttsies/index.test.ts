import { describe, expect, it } from "vitest";
import { formatNativeShareText } from "../../nativeShare.js";
import { puttsiesGame } from "./index.js";

describe("puttsiesGame parser", () => {
  it("parses a daily share with to-par, squares, and streak", () => {
    const sample = `Puttsies No. 81 · 24 strokes (-3)
🟪🟩🟪🟨🟩🟩🟧🟩🟪 🔥 5
https://puttsies.dev`;
    const parsed = puttsiesGame.parse(sample);
    expect(parsed).not.toBeNull();
    expect(parsed?.gameSlug).toBe("puttsies");
    expect(parsed?.puzzleNumber).toBe(81);
    expect(parsed?.puzzleDate).toBe("2026-12-23");
    expect(parsed?.score).toBe(24);
    expect(parsed?.won).toBe(true);
    expect(parsed?.notation).toBe("pt24-3:PGPYGGOGP");

    const decoded = puttsiesGame.decodeNotation(parsed!.notation);
    expect(decoded?.summaryLabel).toBe("24 strokes (-3)");
    expect(decoded?.grid).toEqual(["🟪🟩🟪🟨🟩🟩🟧🟩🟪"]);

    const native = formatNativeShareText({
      gameSlug: "puttsies",
      puzzleNumber: parsed!.puzzleNumber,
      puzzleDate: parsed!.puzzleDate,
      score: parsed!.score,
      maxScore: parsed!.maxScore,
      won: parsed!.won,
      notation: parsed!.notation,
      notationVersion: 1,
    });
    const reparsed = puttsiesGame.parse(native);
    expect(reparsed?.puzzleNumber).toBe(81);
    expect(reparsed?.notation).toBe("pt24-3:PGPYGGOGP");
  });

  it("handles even par and over par formats", () => {
    const parsed = puttsiesGame.parse(
      `Puttsies No. 1 · 27 strokes (E)\n🟩🟩🟩🟩🟩🟩🟩🟩🟩\nhttps://puttsies.dev`,
    );
    expect(parsed?.puzzleDate).toBe("2026-10-04");
    expect(parsed?.notation).toBe("pt27E:GGGGGGGGG");
  });

  it("rejects unrelated text and invalid notation", () => {
    expect(puttsiesGame.parse("Puttsies is a cute golf game")).toBeNull();
    expect(puttsiesGame.decodeNotation("pt0")).toBeNull();
  });
});
