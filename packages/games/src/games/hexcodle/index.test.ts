import { describe, expect, it } from "vitest";
import { formatNativeShareText } from "../../nativeShare.js";
import { hexcodleGame } from "./index.js";

describe("hexcodleGame parser", () => {
  it("parses a winning Hexcodle share and roundtrips notation and native share", () => {
    const sample = `I got Hexcodle #1197 in 4! Score: 89%

⬇️⬇️⬆️✓⬆️⬆️
✅✅✅✅✅✅

https://hexcodle.com`;
    const parsed = hexcodleGame.parse(sample);
    expect(parsed).not.toBeNull();
    expect(parsed?.gameSlug).toBe("hexcodle");
    expect(parsed?.puzzleNumber).toBe(1197);
    expect(parsed?.puzzleDate).toBe("2026-11-18");
    expect(parsed?.score).toBe(89);
    expect(parsed?.won).toBe(true);
    expect(parsed?.notation).toBe("hx89w:4");

    const native = formatNativeShareText({
      gameSlug: "hexcodle",
      puzzleNumber: parsed!.puzzleNumber,
      puzzleDate: parsed!.puzzleDate,
      score: parsed!.score,
      maxScore: parsed!.maxScore,
      won: parsed!.won,
      notation: parsed!.notation,
      notationVersion: 1,
    });
    const reparsed = hexcodleGame.parse(native);
    expect(reparsed?.puzzleNumber).toBe(1197);
    expect(reparsed?.score).toBe(89);
    expect(reparsed?.notation).toBe("hx89w:4");
  });

  it("parses a loss share and rejects Hexcodle Mini", () => {
    const loss = hexcodleGame.parse(
      `I didn't get Hexcodle #1197 :( Score: 74%\n\n⬇️⬇️⬆️⬆️⬇️⬆️\n\nhttps://hexcodle.com`,
    );
    expect(loss?.won).toBe(false);
    expect(loss?.score).toBe(74);
    expect(loss?.notation).toBe("hx74x");
    expect(
      hexcodleGame.parse(`I got Hexcodle Mini #50 in 2! Score: 95%\n\nhttps://hexcodle.com/mini`),
    ).toBeNull();
  });

  it("rejects unrelated text and invalid notation", () => {
    expect(hexcodleGame.parse("Hexcodle is fun")).toBeNull();
    expect(hexcodleGame.decodeNotation("hx101w")).toBeNull();
  });
});
