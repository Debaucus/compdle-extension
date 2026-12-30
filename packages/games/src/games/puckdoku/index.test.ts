import { describe, expect, it } from "vitest";
import { formatNativeShareText } from "../../nativeShare.js";
import { puckdokuGame } from "./index.js";

describe("puckdokuGame parser", () => {
  it("parses a live Puckdoku share with uniqueness and roundtrips notation & nativeShare", () => {
    const sample = `Puckdoku Game 1235 - 8/9:

42 Uniqueness
🟩🟩🟩
🟩⬜🟩
🟩🟩🟩

https://www.puckdoku.com`;

    const parsed = puckdokuGame.parse(sample);
    expect(parsed).not.toBeNull();
    expect(parsed?.gameSlug).toBe("puckdoku");
    expect(parsed?.puzzleNumber).toBe(1235);
    expect(parsed?.puzzleDate).toBe("2026-11-18");
    expect(parsed?.score).toBe(8);
    expect(parsed?.maxScore).toBe(9);
    expect(parsed?.won).toBe(true);
    expect(parsed?.summaryLabel).toBe("8/9 (42 Uniq)");
    expect(parsed?.grid).toEqual(["🟩🟩🟩", "🟩⬜🟩", "🟩🟩🟩"]);
    expect(parsed?.metadata).toEqual({ correct: 8, uniqueness: 42 });
    expect(parsed?.notation).toBe("c8/9:GGG/GWG/GGGu42");

    const decoded = puckdokuGame.decodeNotation(parsed!.notation);
    expect(decoded).toEqual({
      summaryLabel: "8/9 (42 Uniq)",
      grid: ["🟩🟩🟩", "🟩⬜🟩", "🟩🟩🟩"],
      metadata: { correct: 8, uniqueness: 42 },
    });

    const native = formatNativeShareText(parsed!);
    const reparsed = puckdokuGame.parse(native);
    expect(reparsed?.notation).toBe(parsed?.notation);
  });

  it("parses 9/9🏆 shares, compact headers, and 0/9 losses", () => {
    const perfect = `Puckdoku 1259 - 9/9🏆:
Uniqueness: 18
🟩🟩🟩
🟩🟩🟩
🟩🟩🟩
https://www.puckdoku.com`;
    const p1 = puckdokuGame.parse(perfect);
    expect(p1?.puzzleDate).toBe("2026-12-12");
    expect(p1?.score).toBe(9);
    expect(p1?.won).toBe(true);
    expect(p1?.notation).toBe("c9/9:GGG/GGG/GGGu18");

    const loss = `Puckdoku Game 1235 - 0/9:
⬜⬜⬜
⬜⬜⬜
⬜⬜⬜`;
    const p2 = puckdokuGame.parse(loss);
    expect(p2?.score).toBe(0);
    expect(p2?.won).toBe(false);
    expect(p2?.summaryLabel).toBe("0/9");
    expect(p2?.notation).toBe("c0/9:WWW/WWW/WWW");
  });

  it("rejects mismatched counts, unrelated text, and malformed notations", () => {
    expect(puckdokuGame.parse("Wordle 1,245 3/6\n\n🟩🟩🟩🟩🟩")).toBeNull();
    expect(
      puckdokuGame.parse("Puckdoku Game 1235 - 9/9:\n🟩🟩🟩\n🟩⬜🟩\n🟩🟩🟩"),
    ).toBeNull();
    expect(puckdokuGame.decodeNotation("c9/9:GGG/GWG/GGG")).toBeNull();
    expect(puckdokuGame.decodeNotation("c8/9:GGG/GWG/GGG", 2)).toBeNull();
  });
});
