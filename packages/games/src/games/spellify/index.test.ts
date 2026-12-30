import { describe, expect, it } from "vitest";
import { formatNativeShareText } from "../../nativeShare.js";
import { spellifyGame } from "./index.js";

describe("spellifyGame parser", () => {
  it("parses a winning Spellify share and roundtrips notation and native share", () => {
    const sample = `Spellify 992
🔵
🟥🟩🟥🟩✅
https://edhrec.com/games/spellify`;
    const parsed = spellifyGame.parse(sample);
    expect(parsed).not.toBeNull();
    expect(parsed?.gameSlug).toBe("spellify");
    expect(parsed?.puzzleNumber).toBe(992);
    expect(parsed?.puzzleDate).toBe("2026-11-18");
    expect(parsed?.score).toBe(2);
    expect(parsed?.won).toBe(true);
    expect(parsed?.notation).toBe("spnw:RGRG");

    const native = formatNativeShareText({
      gameSlug: "spellify",
      puzzleNumber: parsed!.puzzleNumber,
      puzzleDate: parsed!.puzzleDate,
      score: parsed!.score,
      maxScore: parsed!.maxScore,
      won: parsed!.won,
      notation: parsed!.notation,
      notationVersion: 1,
    });
    const reparsed = spellifyGame.parse(native);
    expect(reparsed?.puzzleNumber).toBe(992);
    expect(reparsed?.notation).toBe("spnw:RGRG");
  });

  it("supports Hard Mode and losses while rejecting Salt mode", () => {
    const loss = spellifyGame.parse(
      `Spellify Hard Mode 993\n💀\n🟥🟥🟥🟥❌\nhttps://edhrec.com/games/spellify/hard`,
    );
    expect(loss?.won).toBe(false);
    expect(loss?.metadata.hardMode).toBe(true);
    expect(loss?.notation).toBe("sphx:RRRR");
    expect(
      spellifyGame.parse(`Spellify Salt 993 (1 of 3)\n💀\n🟩✅\nhttps://edhrec.com/games/spellify/salt`),
    ).toBeNull();
  });

  it("rejects unrelated text and invalid notation", () => {
    expect(spellifyGame.parse("Spellify is fun")).toBeNull();
    expect(spellifyGame.decodeNotation("spxw:GG")).toBeNull();
  });
});
