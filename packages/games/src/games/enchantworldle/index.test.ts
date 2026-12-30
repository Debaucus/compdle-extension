import { describe, expect, it } from "vitest";
import { formatNativeShareText } from "../../nativeShare.js";
import { enchantworldleGame } from "./index.js";

describe("enchantworldleGame parser", () => {
  it("parses a winning share and roundtrips notation and native share", () => {
    const sample = `Enchant Worldle #1704 3/10
https://enchantworldle.com

⬛🟨⬛⬛🟩⬛
🟩🟩🟨🟩⬛🟨
🟩🟩🟩🟩🟩🟩`;
    const parsed = enchantworldleGame.parse(sample);
    expect(parsed).not.toBeNull();
    expect(parsed?.gameSlug).toBe("enchantworldle");
    expect(parsed?.puzzleNumber).toBe(1704);
    expect(parsed?.puzzleDate).toBe("2026-11-18");
    expect(parsed?.score).toBe(3);
    expect(parsed?.maxScore).toBe(10);
    expect(parsed?.won).toBe(true);
    expect(parsed?.notation).toBe("ew3/10:BYBBGB/GGYGBY/GGGGGG");

    const native = formatNativeShareText({
      gameSlug: "enchantworldle",
      puzzleNumber: parsed!.puzzleNumber,
      puzzleDate: parsed!.puzzleDate,
      score: parsed!.score,
      maxScore: parsed!.maxScore,
      won: parsed!.won,
      notation: parsed!.notation,
      notationVersion: 1,
    });
    const reparsed = enchantworldleGame.parse(native);
    expect(reparsed?.puzzleNumber).toBe(1704);
    expect(reparsed?.notation).toBe("ew3/10:BYBBGB/GGYGBY/GGGGGG");
  });

  it("parses a loss share", () => {
    const parsed = enchantworldleGame.parse(
      `Enchant Worldle #1 X/10\nhttps://enchantworldle.com\n\n⬛⬛⬛⬛⬛⬛`,
    );
    expect(parsed?.won).toBe(false);
    expect(parsed?.summaryLabel).toBe("X/10");
    expect(parsed?.notation).toBe("ewX/10:BBBBBB");
  });

  it("rejects unrelated text and invalid notation", () => {
    expect(enchantworldleGame.parse("Enchant Worldle is fun")).toBeNull();
    expect(enchantworldleGame.decodeNotation("ew11/10")).toBeNull();
  });
});
