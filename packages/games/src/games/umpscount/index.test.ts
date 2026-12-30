import { describe, expect, it } from "vitest";
import { formatNativeShareText } from "../../nativeShare.js";
import { umpscountGame } from "./index.js";

describe("umpscountGame parser", () => {
  it("parses a daily share with streak, score, tier, and pitch squares", () => {
    const sample = `⚾ Ump's Count · Nov 18 · 🔥4
🏆 42/50 · Big League
🟩🟩🟥🟩🟩 4/5 calls right

Think you can call it better?
https://umpscount.com`;
    const parsed = umpscountGame.parse(sample, { fallbackDate: "2026-12-23" });
    expect(parsed).not.toBeNull();
    expect(parsed?.gameSlug).toBe("umpscount");
    expect(parsed?.puzzleDate).toBe("2026-11-18");
    expect(parsed?.score).toBe(42);
    expect(parsed?.maxScore).toBe(50);
    expect(parsed?.won).toBe(true);
    expect(parsed?.notation).toBe("uc42/50:GGRGG");

    const decoded = umpscountGame.decodeNotation(parsed!.notation);
    expect(decoded?.summaryLabel).toBe("42/50");
    expect(decoded?.grid).toEqual(["🟩🟩🟥🟩🟩 4/5"]);

    const native = formatNativeShareText({
      gameSlug: "umpscount",
      puzzleNumber: parsed!.puzzleNumber,
      puzzleDate: parsed!.puzzleDate,
      score: parsed!.score,
      maxScore: parsed!.maxScore,
      won: parsed!.won,
      notation: parsed!.notation,
      notationVersion: 1,
    });
    const reparsed = umpscountGame.parse(native, { fallbackDate: "2026-12-23" });
    expect(reparsed?.puzzleDate).toBe("2026-11-18");
    expect(reparsed?.score).toBe(42);
    expect(reparsed?.notation).toBe("uc42/50:GGRGG");
  });

  it("handles decimal scores and late calls", () => {
    const sample = `⚾ Ump’s Count · Dec 7
🏅 37.25/50 · Minor League
🟩⬛🟩🟥🟩 3/5`;
    const parsed = umpscountGame.parse(sample, { fallbackDate: "2026-12-23" });
    expect(parsed?.score).toBe(37.25);
    expect(parsed?.notation).toBe("uc37.25/50:GBGRG");
  });

  it("rejects unrelated text and invalid notation", () => {
    expect(umpscountGame.parse("Ump's Count is fun")).toBeNull();
    expect(umpscountGame.decodeNotation("uc99/50:GGGGG")).toBeNull();
  });
});
