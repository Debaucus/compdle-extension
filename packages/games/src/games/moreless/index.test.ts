import { describe, expect, it } from "vitest";
import { formatNativeShareText } from "../../nativeShare.js";
import { morelessGame } from "./index.js";

describe("morelessGame parser", () => {
  it("parses a full 5-category daily More/Less share and roundtrips notation & nativeShare", () => {
    const sample = `More/Less #447 — 18/25

🟩🟩🟥🟩🟩 Google Searches
🟩🟩🟩🟩🟥 Spotify Streams
🟩🟥🟩🟩🟩 Movie Ratings
🟩🟩🟩🟥🟥 Prices
🟩🟩🟩🟩🟩 Trivia

Play at lessgames.com/moreless`;

    const parsed = morelessGame.parse(sample);
    expect(parsed).not.toBeNull();
    expect(parsed?.gameSlug).toBe("moreless");
    expect(parsed?.puzzleNumber).toBe(447);
    expect(parsed?.puzzleDate).toBe("2026-11-18");
    expect(parsed?.score).toBe(18);
    expect(parsed?.maxScore).toBe(25);
    expect(parsed?.won).toBe(true);
    expect(parsed?.summaryLabel).toBe("18/25");
    expect(parsed?.grid).toEqual([
      "🟩🟩🟥🟩🟩",
      "🟩🟩🟩🟩🟥",
      "🟩🟥🟩🟩🟩",
      "🟩🟩🟩🟥🟥",
      "🟩🟩🟩🟩🟩",
    ]);
    expect(parsed?.metadata).toEqual({ points: 18, totalRounds: 25 });
    expect(parsed?.notation).toBe("p18/25:GGRGG/GGGGR/GRGGG/GGGRR/GGGGG");

    const decoded = morelessGame.decodeNotation(parsed!.notation);
    expect(decoded).toEqual({
      summaryLabel: "18/25",
      grid: parsed!.grid,
      metadata: { points: 18, totalRounds: 25 },
    });

    const native = formatNativeShareText(parsed!);
    const reparsed = morelessGame.parse(native);
    expect(reparsed?.notation).toBe(parsed?.notation);
  });

  it("parses single-category shares and 0-score losses", () => {
    const single = `More/Less #1 (Google Searches) - 4/5
🟩🟩🟩🟩🟥
lessgames.com/moreless`;
    const p1 = morelessGame.parse(single);
    expect(p1?.puzzleDate).toBe("2025-08-29");
    expect(p1?.score).toBe(4);
    expect(p1?.maxScore).toBe(5);
    expect(p1?.won).toBe(true);

    const loss = `More/Less #447 — 0/5
🟥🟥🟥🟥🟥`;
    const p2 = morelessGame.parse(loss);
    expect(p2?.score).toBe(0);
    expect(p2?.won).toBe(false);
    expect(p2?.notation).toBe("p0/5:RRRRR");
  });

  it("rejects unrelated text and malformed notations", () => {
    expect(
      morelessGame.parse("Wordle 1,245 3/6\n\n🟩🟩🟩🟩🟩"),
    ).toBeNull();
    expect(morelessGame.parse("More/Less #447 — 18/25")).toBeNull();
    expect(morelessGame.decodeNotation("p30/25:GGGGG")).toBeNull();
    expect(morelessGame.decodeNotation("p18/25:GGRGG", 2)).toBeNull();
  });
});
