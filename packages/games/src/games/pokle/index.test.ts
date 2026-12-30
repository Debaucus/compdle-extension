import { describe, expect, it } from "vitest";
import { formatNativeShareText } from "../../nativeShare.js";
import { pokleGame } from "./index.js";

describe("pokleGame parser", () => {
  it("parses a winning Pokle share and roundtrips notation and native share", () => {
    const sample = `#Pokle #1602
⬜🟨⬜
🟨🟩⬜
🟩🟩🟩
poklegame.com`;
    const parsed = pokleGame.parse(sample);
    expect(parsed).not.toBeNull();
    expect(parsed?.gameSlug).toBe("pokle");
    expect(parsed?.puzzleNumber).toBe(1602);
    expect(parsed?.puzzleDate).toBe("2026-11-18");
    expect(parsed?.score).toBe(3);
    expect(parsed?.won).toBe(true);
    expect(parsed?.notation).toBe("pk3:WYW/YGW/GGG");

    const native = formatNativeShareText({
      gameSlug: "pokle",
      puzzleNumber: parsed!.puzzleNumber,
      puzzleDate: parsed!.puzzleDate,
      score: parsed!.score,
      maxScore: parsed!.maxScore,
      won: parsed!.won,
      notation: parsed!.notation,
      notationVersion: 1,
    });
    const reparsed = pokleGame.parse(native);
    expect(reparsed?.puzzleNumber).toBe(1602);
    expect(reparsed?.score).toBe(3);
    expect(reparsed?.notation).toBe("pk3:WYW/YGW/GGG");
  });

  it("detects a loss when the final row is not all green", () => {
    const sample = `#Pokle #1602
⬜⬜⬜
🟨⬜⬜
⬜🟨⬜
🟨🟩⬜
🟩🟨⬜
🟩🟩🟨
poklegame.com`;
    const parsed = pokleGame.parse(sample);
    expect(parsed?.won).toBe(false);
    expect(parsed?.summaryLabel).toBe("X/6");
    expect(parsed?.score).toBe(7);
  });

  it("rejects unrelated text and invalid notation", () => {
    expect(pokleGame.parse("Pokle is poker Wordle")).toBeNull();
    expect(pokleGame.decodeNotation("pk7")).toBeNull();
  });
});
