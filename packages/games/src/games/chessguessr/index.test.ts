import { describe, expect, it } from "vitest";
import { formatNativeShareText } from "../../nativeShare.js";
import { chessguessrGame } from "./index.js";

describe("chessguessrGame parser", () => {
  it("parses a winning Chessguessr share and roundtrips notation and native share", () => {
    const sample = `Chessguessr #1587 3/5

⬛🟨⬛🟩⬛
🟩⬛🟨🟩🟩
🟩🟩🟩🟩🟩

https://chessguessr.com`;
    const parsed = chessguessrGame.parse(sample);
    expect(parsed).not.toBeNull();
    expect(parsed?.gameSlug).toBe("chessguessr");
    expect(parsed?.puzzleNumber).toBe(1587);
    expect(parsed?.puzzleDate).toBe("2026-11-18");
    expect(parsed?.score).toBe(3);
    expect(parsed?.won).toBe(true);
    expect(parsed?.notation).toBe("cg3:BYBGB/GBYGG/GGGGG");

    const native = formatNativeShareText({
      gameSlug: "chessguessr",
      puzzleNumber: parsed!.puzzleNumber,
      puzzleDate: parsed!.puzzleDate,
      score: parsed!.score,
      maxScore: parsed!.maxScore,
      won: parsed!.won,
      notation: parsed!.notation,
      notationVersion: 1,
    });
    const reparsed = chessguessrGame.parse(native);
    expect(reparsed?.puzzleNumber).toBe(1587);
    expect(reparsed?.notation).toBe("cg3:BYBGB/GBYGG/GGGGG");
  });

  it("parses a loss share", () => {
    const parsed = chessguessrGame.parse(
      `Chessguessr #1 X/5\n\n⬛⬛⬛⬛⬛\nhttps://chessguessr.com`,
    );
    expect(parsed?.won).toBe(false);
    expect(parsed?.summaryLabel).toBe("X/5");
  });

  it("rejects unrelated text and invalid notation", () => {
    expect(chessguessrGame.parse("Chessguessr is great")).toBeNull();
    expect(chessguessrGame.decodeNotation("cg6")).toBeNull();
  });
});
