import { describe, expect, it } from "vitest";
import { formatNativeShareText } from "../../nativeShare.js";
import { compareGameScores } from "../../registry.js";
import { daybrixGame } from "./index.js";

describe("daybrixGame parser", () => {
  it("parses a daily win share and roundtrips notation and native share", () => {
    const sample = `🧱 #DayBrix for Wavy Wednesday, 23 Dec 2026: 🌟100% in 42.3 seconds
https://vole.wtf/daybrix/`;
    const parsed = daybrixGame.parse(sample);
    expect(parsed).not.toBeNull();
    expect(parsed?.gameSlug).toBe("daybrix");
    expect(parsed?.puzzleDate).toBe("2026-12-23");
    expect(parsed?.score).toBe(42.3);
    expect(parsed?.won).toBe(true);
    expect(parsed?.notation).toBe("dbw423");

    const decoded = daybrixGame.decodeNotation(parsed!.notation);
    expect(decoded?.summaryLabel).toBe("100% in 42.3s");

    const native = formatNativeShareText({
      gameSlug: "daybrix",
      puzzleNumber: parsed!.puzzleNumber,
      puzzleDate: parsed!.puzzleDate,
      score: parsed!.score,
      maxScore: parsed!.maxScore,
      won: parsed!.won,
      notation: parsed!.notation,
      notationVersion: 1,
    });
    const reparsed = daybrixGame.parse(native);
    expect(reparsed?.puzzleDate).toBe("2026-12-23");
    expect(reparsed?.score).toBe(42.3);
    expect(reparsed?.won).toBe(true);
  });

  it("parses a daily partial loss share", () => {
    const sample = `🧱 #DayBrix for Sloth Sunday, 20 Dec 2026: 75% complete
https://vole.wtf/daybrix/`;
    const parsed = daybrixGame.parse(sample);
    expect(parsed).not.toBeNull();
    expect(parsed?.won).toBe(false);
    expect(parsed?.score).toBe(75);
    expect(parsed?.notation).toBe("dbl75");
    expect(daybrixGame.decodeNotation("dbl75")?.summaryLabel).toBe("75%");
  });

  it("ranks faster wins first and higher completion percentages among losses", () => {
    expect(
      compareGameScores(
        "daybrix",
        { won: true, score: 35.2, notation: "dbw352" },
        { won: true, score: 48.0, notation: "dbw480" },
      ),
    ).toBeLessThan(0);
    expect(
      compareGameScores(
        "daybrix",
        { won: false, score: 88, notation: "dbl88" },
        { won: false, score: 40, notation: "dbl40" },
      ),
    ).toBeLessThan(0);
    expect(
      compareGameScores(
        "daybrix",
        { won: true, score: 99.9, notation: "dbw999" },
        { won: false, score: 95, notation: "dbl95" },
      ),
    ).toBeLessThan(0);
  });

  it("rejects arcade mode and non-DayBrix text", () => {
    expect(
      daybrixGame.parse("👾 #DayBrix Arcade Mode: 🥇52 rows\nhttps://vole.wtf/daybrix/"),
    ).toBeNull();
    expect(daybrixGame.parse("Just talking about #DayBrix today.")).toBeNull();
    expect(daybrixGame.decodeNotation("dbw0")).toBeNull();
    expect(daybrixGame.decodeNotation("dbl100")).toBeNull();
  });
});
