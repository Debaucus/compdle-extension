import { describe, expect, it } from "vitest";
import { compareGameScores } from "../../registry.js";
import { dailyorbsGame } from "./index.js";

describe("dailyorbsGame parser", () => {
  it("parses a winning Daily Orbs share with colour line breaks and trophy on its own line", () => {
    const sample = `DailyOrbs November 12 2026
https://dailyorbs.com/2026-11-12?utm_source=share
💜🟣💜🟣💜🟢💙🔵💙💙💚💚💚🟠🧡🧡🟠🏆`;

    const parsed = dailyorbsGame.parse(sample);
    expect(parsed).not.toBeNull();
    expect(parsed?.gameSlug).toBe("dailyorbs");
    expect(parsed?.puzzleDate).toBe("2026-11-12");
    expect(parsed?.puzzleNumber).toBe(210);
    expect(parsed?.won).toBe(true);
    expect(parsed?.score).toBe(11);
    expect(parsed?.maxScore).toBe(12);
    expect(parsed?.summaryLabel).toBe("11 mistakes");
    expect(parsed?.metadata).toEqual({ orbs: 6, mistakes: 11 });
    expect(parsed?.notation).toBe("pPpPpGbBbbgggOooOT");
    expect(parsed?.grid).toEqual([
      "💜🟣💜🟣💜",
      "🟢",
      "💙🔵💙💙",
      "💚💚💚",
      "🟠🧡🧡🟠",
      "🏆",
    ]);

    const decoded = dailyorbsGame.decodeNotation(parsed!.notation);
    expect(decoded).toEqual({
      summaryLabel: "11 mistakes",
      grid: [
        "💜🟣💜🟣💜",
        "🟢",
        "💙🔵💙💙",
        "💚💚💚",
        "🟠🧡🧡🟠",
        "🏆",
      ],
      metadata: { orbs: 6, mistakes: 11 },
    });
  });

  it("parses a losing Daily Orbs share without trophy with colour line breaks", () => {
    const sample = `DailyOrbs November 18 2026
https://dailyorbs.com/2026-11-18?utm_source=share
🟢💚💚💚🔵💙💙💙💜🟣💜🟣🟣🧡🧡🧡`;

    const parsed = dailyorbsGame.parse(sample);
    expect(parsed).not.toBeNull();
    expect(parsed?.puzzleDate).toBe("2026-11-18");
    expect(parsed?.puzzleNumber).toBe(216);
    expect(parsed?.won).toBe(false);
    expect(parsed?.score).toBe(11);
    expect(parsed?.summaryLabel).toBe("X (5/6)");
    expect(parsed?.metadata).toEqual({ orbs: 5, mistakes: 11 });
    expect(parsed?.notation).toBe("GgggBbbbpPpPPooo");
    expect(parsed?.grid).toEqual([
      "🟢💚💚💚",
      "🔵💙💙💙",
      "💜🟣💜🟣🟣",
      "🧡🧡🧡",
    ]);

    const decoded = dailyorbsGame.decodeNotation(parsed!.notation);
    expect(decoded?.summaryLabel).toBe("X (5/6)");
    expect(decoded?.grid).toEqual([
      "🟢💚💚💚",
      "🔵💙💙💙",
      "💜🟣💜🟣🟣",
      "🧡🧡🧡",
    ]);
  });

  it("parses a flawless 0-mistake win without URL", () => {
    const sample = `DailyOrbs November 18 2026
🟣🟣🟣🟢🟢🟢🏆`;

    const parsed = dailyorbsGame.parse(sample);
    expect(parsed).not.toBeNull();
    expect(parsed?.won).toBe(true);
    expect(parsed?.score).toBe(0);
    expect(parsed?.summaryLabel).toBe("Perfect (0 mistakes)");
    expect(parsed?.notation).toBe("PPPGGGT");
    expect(parsed?.grid).toEqual(["🟣🟣🟣", "🟢🟢🟢", "🏆"]);
  });

  it("rejects malformed notations", () => {
    expect(dailyorbsGame.decodeNotation("INVALID!")).toBeNull();
    expect(dailyorbsGame.decodeNotation("PPPGGGT", 2)).toBeNull();
  });

  it("ranks losses with more collected orbs ahead of fewer orbs", () => {
    const fiveOrbs = dailyorbsGame.parse(`DailyOrbs November 18 2026
🟢💚💚💚🔵💙💙💙💜🟣💜🟣🟣🧡🧡🧡`)!;
    const threeOrbs = dailyorbsGame.parse(`DailyOrbs November 18 2026
🟢💚💚💚🔵💙💙💙🟣🧡🧡🧡🧡🧡🧡`)!;
    const fiveOrbsTie = dailyorbsGame.parse(`DailyOrbs November 18 2026
🟣💜💜💜🔵💙💙💙🟢💚💚💚🟣🟣🧡🧡`)!;

    expect(fiveOrbs.summaryLabel).toBe("X (5/6)");
    expect(threeOrbs.summaryLabel).toBe("X (3/6)");
    expect(compareGameScores("dailyorbs", fiveOrbs, threeOrbs)).toBeLessThan(0);
    expect(compareGameScores("dailyorbs", threeOrbs, fiveOrbs)).toBeGreaterThan(0);
    expect(compareGameScores("dailyorbs", fiveOrbs, fiveOrbsTie)).toBe(0);
  });
});
