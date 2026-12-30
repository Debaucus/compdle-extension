import { describe, expect, it } from "vitest";
import { formatNativeShareText } from "../../nativeShare.js";
import { puttdayGame } from "./index.js";

describe("puttdayGame parser", () => {
  it("parses a share with percentile, streak, restarts, and shot dots", () => {
    const sample = `putt.day #225 ⛳ 3/4 Birdie · 1 restart · 🔥4
🌍 beat 72% of today's golfers
🟢🟡🟢
Can you beat 3?
https://putt.day`;
    const parsed = puttdayGame.parse(sample);
    expect(parsed).not.toBeNull();
    expect(parsed?.gameSlug).toBe("puttday");
    expect(parsed?.puzzleNumber).toBe(225);
    expect(parsed?.puzzleDate).toBe("2026-12-23");
    expect(parsed?.score).toBe(3);
    expect(parsed?.won).toBe(true);
    expect(parsed?.notation).toBe("pd3/4:gyg");

    const decoded = puttdayGame.decodeNotation(parsed!.notation);
    expect(decoded?.summaryLabel).toBe("3/4 Birdie");
    expect(decoded?.grid).toEqual(["🟢🟡🟢"]);

    const native = formatNativeShareText({
      gameSlug: "puttday",
      puzzleNumber: parsed!.puzzleNumber,
      puzzleDate: parsed!.puzzleDate,
      score: parsed!.score,
      maxScore: parsed!.maxScore,
      won: parsed!.won,
      notation: parsed!.notation,
      notationVersion: 1,
    });
    const reparsed = puttdayGame.parse(native);
    expect(reparsed?.puzzleNumber).toBe(225);
    expect(reparsed?.score).toBe(3);
    expect(reparsed?.notation).toBe("pd3/4:gyg");
  });

  it("parses a hole-in-one without extra stats", () => {
    const sample = `putt.day #1 ⛳ 1/3 Hole-in-one!
🟢
Can you match it?
https://putt.day`;
    const parsed = puttdayGame.parse(sample);
    expect(parsed).not.toBeNull();
    expect(parsed?.puzzleDate).toBe("2026-05-13");
    expect(parsed?.notation).toBe("pd1/3:g");
  });

  it("handles overflow +N shots and rejects unrelated text", () => {
    const sample = `putt.day #100 ⛳ 22/5 +17
🟢🟢🟡🔴🟢🟢🟡🔴🟢🟢🟡🔴🟢🟢🟡🔴🟢🟢🟡🔴 +2
Can you beat 22?
https://putt.day`;
    const parsed = puttdayGame.parse(sample);
    expect(parsed?.notation).toBe("pd22/5:ggyrggyrggyrggyrggyr+2");
    expect(puttdayGame.parse("What a nice putt.day weather")).toBeNull();
    expect(puttdayGame.decodeNotation("pd0/3")).toBeNull();
  });
});
