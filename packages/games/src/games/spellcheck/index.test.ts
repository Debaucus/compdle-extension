import { describe, expect, it } from "vitest";
import { formatNativeShareText } from "../../nativeShare.js";
import { spellcheckGame } from "./index.js";

describe("spellcheckGame parser", () => {
  it("parses a 3-level Spellcheck share and roundtrips notation & nativeShare", () => {
    const sample = `Spellcheck #1358
🟩🟩🟩🟩🟩
🟩🟩🟨🟩🟥
🟩🟥🟩🟥🟥
https://spellcheck.xyz`;

    const parsed = spellcheckGame.parse(sample);
    expect(parsed).not.toBeNull();
    expect(parsed?.gameSlug).toBe("spellcheck");
    expect(parsed?.puzzleNumber).toBe(1358);
    expect(parsed?.puzzleDate).toBe("2026-11-18");
    expect(parsed?.score).toBe(10);
    expect(parsed?.maxScore).toBe(15);
    expect(parsed?.won).toBe(true);
    expect(parsed?.summaryLabel).toBe("10/15");
    expect(parsed?.grid).toEqual(["🟩🟩🟩🟩🟩", "🟩🟩🟨🟩🟥", "🟩🟥🟩🟥🟥"]);
    expect(parsed?.metadata).toEqual({ correct: 10, total: 15 });
    expect(parsed?.notation).toBe("c10/15:GGGGG/GGYGR/GRGRR");

    const decoded = spellcheckGame.decodeNotation(parsed!.notation);
    expect(decoded).toEqual({
      summaryLabel: "10/15",
      grid: ["🟩🟩🟩🟩🟩", "🟩🟩🟨🟩🟥", "🟩🟥🟩🟥🟥"],
      metadata: { correct: 10, total: 15 },
    });

    const native = formatNativeShareText(parsed!);
    const reparsed = spellcheckGame.parse(native);
    expect(reparsed?.notation).toBe(parsed?.notation);
  });

  it("parses single-row 4/5-word shares and 0-score losses", () => {
    const single = `Spellcheck #425
https://spellcheck.xyz

🟩🟩🟥🟨`;
    const p1 = spellcheckGame.parse(single);
    expect(p1?.score).toBe(2);
    expect(p1?.maxScore).toBe(4);
    expect(p1?.won).toBe(true);
    expect(p1?.notation).toBe("c2/4:GGRY");

    const loss = `Spellcheck #425
🟥🟥🟥🟥🟥`;
    const p2 = spellcheckGame.parse(loss);
    expect(p2?.score).toBe(0);
    expect(p2?.maxScore).toBe(5);
    expect(p2?.won).toBe(false);
    expect(p2?.notation).toBe("c0/5:RRRRR");
  });

  it("rejects unrelated text and malformed notations", () => {
    expect(
      spellcheckGame.parse("Wordle 1,245 3/6\n\n🟩🟩🟩🟩🟩"),
    ).toBeNull();
    expect(
      spellcheckGame.parse("Spellcheck #425\nhttps://spellcheck.xyz"),
    ).toBeNull();
    expect(spellcheckGame.decodeNotation("c15/15:GGGGG")).toBeNull();
    expect(spellcheckGame.decodeNotation("c5/5:GGGGG", 2)).toBeNull();
  });
});
