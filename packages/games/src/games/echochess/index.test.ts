import { describe, expect, it } from "vitest";
import { formatNativeShareText } from "../../nativeShare.js";
import { echochessGame } from "./index.js";

describe("echochessGame parser", () => {
  it("parses a daily Echo Chess share and roundtrips notation and native share", () => {
    const sample = `ECHO CHESS
Daily Classic 2026-11-18

♟️♞♜
⬜️🟨✅
✅✅✅
⭐⭐☆

12 sec
2 tries
7 moves

https://echochess.com`;
    const parsed = echochessGame.parse(sample);
    expect(parsed).not.toBeNull();
    expect(parsed?.gameSlug).toBe("echochess");
    expect(parsed?.puzzleDate).toBe("2026-11-18");
    expect(parsed?.score).toBe(7);
    expect(parsed?.won).toBe(true);
    expect(parsed?.notation).toBe("ec7:2s2t");

    const native = formatNativeShareText({
      gameSlug: "echochess",
      puzzleNumber: parsed!.puzzleNumber,
      puzzleDate: parsed!.puzzleDate,
      score: parsed!.score,
      maxScore: parsed!.maxScore,
      won: parsed!.won,
      notation: parsed!.notation,
      notationVersion: 1,
    });
    const reparsed = echochessGame.parse(native, { fallbackDate: "2026-11-18" });
    expect(reparsed?.score).toBe(7);
    expect(reparsed?.notation).toBe("ec7:2s2t");
  });

  it("rejects Blitz Mode and unrelated text", () => {
    expect(
      echochessGame.parse(`ECHO CHESS\nBlitz Mode\n\nScore: 10`),
    ).toBeNull();
    expect(echochessGame.parse("Echo Chess is cool")).toBeNull();
    expect(echochessGame.decodeNotation("ec0:3s1t")).toBeNull();
  });
});
