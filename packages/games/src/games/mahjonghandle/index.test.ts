import { describe, expect, it } from "vitest";
import { formatNativeShareText } from "../../nativeShare.js";
import { mahjonghandleGame } from "./index.js";

describe("mahjonghandleGame parser", () => {
  it("parses a 14-tile winning share and roundtrips notation and native share", () => {
    const sample = `Mahjong Handle 1750 3/6
https://mahjong-handle.update.sh/

⬜🟨⬜⬜🟩⬜🟨⬜⬜🟩⬜⬜🟨🟩
🟩🟩🟨⬜🟩🟩⬜🟨🟩🟩⬜⬜🟩🟩
🟩🟩🟩🟩🟩🟩🟩🟩🟩🟩🟩🟩🟩🟩`;
    const parsed = mahjonghandleGame.parse(sample);
    expect(parsed).not.toBeNull();
    expect(parsed?.gameSlug).toBe("mahjonghandle");
    expect(parsed?.puzzleNumber).toBe(1750);
    expect(parsed?.puzzleDate).toBe("2026-11-18");
    expect(parsed?.score).toBe(3);
    expect(parsed?.won).toBe(true);
    expect(parsed?.notation).toBe(
      "mh3:WYWWGWYWWGWWYG/GGYWGGWYGGWWGG/GGGGGGGGGGGGGG",
    );

    const native = formatNativeShareText({
      gameSlug: "mahjonghandle",
      puzzleNumber: parsed!.puzzleNumber,
      puzzleDate: parsed!.puzzleDate,
      score: parsed!.score,
      maxScore: parsed!.maxScore,
      won: parsed!.won,
      notation: parsed!.notation,
      notationVersion: 1,
    });
    const reparsed = mahjonghandleGame.parse(native);
    expect(reparsed?.puzzleNumber).toBe(1750);
    expect(reparsed?.score).toBe(3);
  });

  it("parses a loss share", () => {
    const parsed = mahjonghandleGame.parse(
      `Mahjong Handle 1750 X/6\nhttps://mahjong-handle.update.sh/\n\n⬜⬜⬜⬜⬜⬜⬜⬜⬜⬜⬜⬜⬜⬜`,
    );
    expect(parsed?.won).toBe(false);
    expect(parsed?.summaryLabel).toBe("X/6");
  });

  it("rejects unrelated text and invalid notation", () => {
    expect(mahjonghandleGame.parse("Let's play Mahjong Handle!")).toBeNull();
    expect(mahjonghandleGame.decodeNotation("mh7")).toBeNull();
  });
});
