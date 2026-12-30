import { describe, expect, it } from "vitest";
import { formatNativeShareText } from "../../nativeShare.js";
import { chromaGame } from "./index.js";

describe("chromaGame parser", () => {
  it("parses a Chroma share and roundtrips notation and native share", () => {
    const sample = `#Chroma
Challenge 760

✅ Cobalt Blue 
❌ Chartreuse 
✅ Terracotta 
✅ Emerald 
✅ Saffron `;
    const parsed = chromaGame.parse(sample);
    expect(parsed).not.toBeNull();
    expect(parsed?.gameSlug).toBe("chroma");
    expect(parsed?.puzzleNumber).toBe(760);
    expect(parsed?.puzzleDate).toBe("2026-11-18");
    expect(parsed?.score).toBe(4);
    expect(parsed?.maxScore).toBe(5);
    expect(parsed?.won).toBe(true);
    expect(parsed?.notation).toBe("ch4/5:GXGGG");

    const native = formatNativeShareText({
      gameSlug: "chroma",
      puzzleNumber: parsed!.puzzleNumber,
      puzzleDate: parsed!.puzzleDate,
      score: parsed!.score,
      maxScore: parsed!.maxScore,
      won: parsed!.won,
      notation: parsed!.notation,
      notationVersion: 1,
    });
    const reparsed = chromaGame.parse(native);
    expect(reparsed?.puzzleNumber).toBe(760);
    expect(reparsed?.notation).toBe("ch4/5:GXGGG");
  });

  it("rejects unrelated text and invalid notation", () => {
    expect(chromaGame.parse("#Chroma looks pretty")).toBeNull();
    expect(chromaGame.decodeNotation("ch6/5:GGGGG")).toBeNull();
  });
});
