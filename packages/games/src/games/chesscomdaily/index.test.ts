import { describe, expect, it } from "vitest";
import { formatNativeShareText } from "../../nativeShare.js";
import { chesscomdailyGame } from "./index.js";

describe("chesscomdailyGame parser", () => {
  it("parses a Chess.com Daily Puzzle share and roundtrips notation and native share", () => {
    const sample = `I solved the Chess.com Daily Puzzle!
Score: 💚💚💚💚💚 (5/5)
Can you beat my score?
https://www.chess.com/puzzle/daily`;
    const parsed = chesscomdailyGame.parse(sample, { fallbackDate: "2026-11-18" });
    expect(parsed).not.toBeNull();
    expect(parsed?.gameSlug).toBe("chesscomdaily");
    expect(parsed?.puzzleDate).toBe("2026-11-18");
    expect(parsed?.score).toBe(5);
    expect(parsed?.maxScore).toBe(5);
    expect(parsed?.won).toBe(true);
    expect(parsed?.notation).toBe("ccd5/5:GGGGG");

    const native = formatNativeShareText({
      gameSlug: "chesscomdaily",
      puzzleNumber: parsed!.puzzleNumber,
      puzzleDate: parsed!.puzzleDate,
      score: parsed!.score,
      maxScore: parsed!.maxScore,
      won: parsed!.won,
      notation: parsed!.notation,
      notationVersion: 1,
    });
    const reparsed = chesscomdailyGame.parse(native, { fallbackDate: "2026-11-18" });
    expect(reparsed?.puzzleDate).toBe("2026-11-18");
    expect(reparsed?.notation).toBe("ccd5/5:GGGGG");
  });

  it("handles lost hearts and rejects unrelated text", () => {
    const parsed = chesscomdailyGame.parse(
      `Chess.com Daily Puzzle 2026-11-18\n💚💚💚🤍🤍 (3/5)`,
    );
    expect(parsed?.puzzleDate).toBe("2026-11-18");
    expect(parsed?.score).toBe(3);
    expect(parsed?.notation).toBe("ccd3/5:GGGWW");
    expect(chesscomdailyGame.parse("Checking Chess.com today")).toBeNull();
    expect(chesscomdailyGame.decodeNotation("ccd6/5")).toBeNull();
  });
});
