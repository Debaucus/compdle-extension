import { describe, expect, it } from "vitest";
import { waffleGame } from "./index.js";

describe("waffleGame parser", () => {
  it("parses a winning Waffle share for current puzzle date", () => {
    const sample = `#waffle1702 4/5

🟩🟩🟩🟩🟩
🟩⭐⬜⭐🟩
🟩🟩🟩🟩🟩
🟩⭐⬜⭐🟩
🟩🟩🟩🟩🟩

🔥 streak: 12
wafflegame.net`;

    const parsed = waffleGame.parse(sample);
    expect(parsed).not.toBeNull();
    expect(parsed?.gameSlug).toBe("waffle");
    expect(parsed?.puzzleNumber).toBe(1702);
    expect(parsed?.puzzleDate).toBe("2026-09-19");
    expect(parsed?.score).toBe(4);
    expect(parsed?.maxScore).toBe(5);
    expect(parsed?.won).toBe(true);
    expect(parsed?.summaryLabel).toBe("4/5 ⭐");
    expect(parsed?.metadata).toEqual({ stars: 4 });
    expect(parsed?.notation).toBe("4:GGGGG/GSWSG/GGGGG/GSWSG/GGGGG");
    expect(parsed?.grid).toEqual([
      "🟩🟩🟩🟩🟩",
      "🟩⭐⬜⭐🟩",
      "🟩🟩🟩🟩🟩",
      "🟩⭐⬜⭐🟩",
      "🟩🟩🟩🟩🟩",
    ]);

    const decoded = waffleGame.decodeNotation(parsed!.notation);
    expect(decoded).toEqual({
      summaryLabel: "4/5 ⭐",
      grid: parsed?.grid,
      metadata: { stars: 4 },
    });
  });

  it("parses a perfect 5-star Waffle share with sparkling stars and variation selectors", () => {
    const sample = `#waffle1702 5/5

🟩🟩🟩🟩🟩
🟩⭐️⬜⭐️🟩
🟩🟩🌟🟩🟩
🟩⭐️⬜⭐️🟩
🟩🟩🟩🟩🟩

🔥 streak: 42
wafflegame.net`;

    const parsed = waffleGame.parse(sample);
    expect(parsed).not.toBeNull();
    expect(parsed?.puzzleNumber).toBe(1702);
    expect(parsed?.puzzleDate).toBe("2026-09-19");
    expect(parsed?.score).toBe(5);
    expect(parsed?.won).toBe(true);
    expect(parsed?.summaryLabel).toBe("5/5 ⭐");
    expect(parsed?.notation).toBe("5:GGGGG/GSWSG/GGRGG/GSWSG/GGGGG");
  });

  it("parses a failed Waffle share", () => {
    const sample = `#waffle1702 X/5

🟩🟨🟩🟩🟩
🟨⬜⬛⬜🟩
🟩🟩🟨🟩🟩
🟩⬜⬛⬜🟨
🟩🟩🟩🟨🟩

wafflegame.net`;

    const parsed = waffleGame.parse(sample);
    expect(parsed).not.toBeNull();
    expect(parsed?.puzzleNumber).toBe(1702);
    expect(parsed?.won).toBe(false);
    expect(parsed?.score).toBe(0);
    expect(parsed?.summaryLabel).toBe("X/5");
    expect(parsed?.metadata).toEqual({ stars: 0 });
    expect(parsed?.notation).toBe("X:GYGGG/YWBWG/GGYGG/GWBWY/GGGYG");

    const decoded = waffleGame.decodeNotation(parsed!.notation);
    expect(decoded?.summaryLabel).toBe("X/5");
  });

  it("returns null for unrelated text or malformed notations", () => {
    expect(waffleGame.parse("Wordle 1,245 3/6\n\n🟩🟩🟩🟩🟩")).toBeNull();
    expect(waffleGame.decodeNotation("9:GGGGG")).toBeNull();
    expect(waffleGame.decodeNotation("4:GGGGG", 2)).toBeNull();
  });

  it("maps Waffle #1798 to 2026-12-24", () => {
    const sample = `#waffle1798 3/5

🟩🟩🟩🟩🟩
🟩⭐⬜⭐🟩
🟩🟩🟩🟩🟩
🟩⭐⬜⭐🟩
🟩🟩🟩🟩🟩

wafflegame.net`;

    const parsed = waffleGame.parse(sample);
    expect(parsed?.puzzleNumber).toBe(1798);
    expect(parsed?.puzzleDate).toBe("2026-12-24");
  });
});
