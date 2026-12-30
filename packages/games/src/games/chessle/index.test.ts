import { describe, expect, it } from "vitest";
import { formatNativeShareText } from "../../nativeShare.js";
import { chessleGame } from "./index.js";

describe("chessleGame parser", () => {
  it("parses a Normal Chessle share and roundtrips notation and native share", () => {
    const sample = `Chessle 1735 (Normal) 3/6

⬛🟨🟩⬛⬛🟨
🟩🟩🟩⬛🟨⬛
🟩🟩🟩🟩🟩🟩
https://jackli.gg/chessle`;
    const parsed = chessleGame.parse(sample);
    expect(parsed).not.toBeNull();
    expect(parsed?.gameSlug).toBe("chessle");
    expect(parsed?.puzzleNumber).toBe(1735);
    expect(parsed?.puzzleDate).toBe("2026-11-18");
    expect(parsed?.score).toBe(3);
    expect(parsed?.won).toBe(true);
    expect(parsed?.notation).toBe("cl3n:BYGBBY/GGGBYB/GGGGGG");

    const native = formatNativeShareText({
      gameSlug: "chessle",
      puzzleNumber: parsed!.puzzleNumber,
      puzzleDate: parsed!.puzzleDate,
      score: parsed!.score,
      maxScore: parsed!.maxScore,
      won: parsed!.won,
      notation: parsed!.notation,
      notationVersion: 1,
    });
    const reparsed = chessleGame.parse(native);
    expect(reparsed?.puzzleNumber).toBe(1735);
    expect(reparsed?.notation).toBe("cl3n:BYGBBY/GGGBYB/GGGGGG");
  });

  it("parses an Expert loss share with spaces between tiles", () => {
    const sample = `Chessle #1 (Expert) X/6

🟩 ⬛ ⬛ 🟩 ⬛ ⬛ 🟨 ⬛ ⬛ 🟩`;
    const parsed = chessleGame.parse(sample);
    expect(parsed?.won).toBe(false);
    expect(parsed?.metadata.difficulty).toBe("Expert");
    expect(parsed?.notation).toBe("clXe:GBBGBBYBBG");
  });

  it("rejects unrelated text and invalid notation", () => {
    expect(chessleGame.parse("I love playing Chessle")).toBeNull();
    expect(chessleGame.decodeNotation("cl7n")).toBeNull();
  });
});
