import { describe, expect, it } from "vitest";
import { formatNativeShareText } from "../../nativeShare.js";
import { boxofficegameGame } from "./index.js";

describe("boxofficegameGame parser", () => {
  it("parses a live Box-office Game share, keeping historical weekend in puzzleTitle and using fallbackDate", () => {
    const sample = `boxofficega.me
May 17, 1991
✅ 200
✅ 180
❌ 0
✅ 150
✅ 200
➕ 100
🏆 830`;

    const parsed = boxofficegameGame.parse(sample, {
      fallbackDate: "2026-11-18",
    });
    expect(parsed).not.toBeNull();
    expect(parsed?.gameSlug).toBe("boxofficegame");
    expect(parsed?.puzzleDate).toBe("2026-11-18");
    expect(parsed?.puzzleTitle).toBe("May 17, 1991");
    expect(parsed?.puzzleNumber).toBe(1692);
    expect(parsed?.score).toBe(830);
    expect(parsed?.maxScore).toBe(1000);
    expect(parsed?.won).toBe(true);
    expect(parsed?.summaryLabel).toBe("830 pts");
    expect(parsed?.grid).toEqual([
      "✅ 200",
      "✅ 180",
      "❌ 0",
      "✅ 150",
      "✅ 200",
      "➕ 100",
    ]);
    expect(parsed?.metadata).toEqual({ points: 830, correct: 4, bonus: 100 });
    expect(parsed?.notation).toBe("t830:W200/W180/L0/W150/W200+b100");

    const decoded = boxofficegameGame.decodeNotation(parsed!.notation);
    expect(decoded).toEqual({
      summaryLabel: "830 pts",
      grid: ["✅ 200", "✅ 180", "❌ 0", "✅ 150", "✅ 200", "➕ 100"],
      metadata: { points: 830, correct: 4, bonus: 100 },
    });

    const native = formatNativeShareText(parsed!);
    const reparsed = boxofficegameGame.parse(native, {
      fallbackDate: "2026-11-18",
    });
    expect(reparsed?.notation).toBe(parsed?.notation);
    expect(reparsed?.puzzleTitle).toBe("May 17, 1991");
    expect(reparsed?.puzzleDate).toBe("2026-11-18");
  });

  it("handles shares without bonus line and 0-point losses", () => {
    const noBonus = `boxofficega.me
July 14, 1995
✅ 200
❌ 0
❌ 0
❌ 0
❌ 0
🏆 200`;
    const p1 = boxofficegameGame.parse(noBonus, {
      fallbackDate: "2026-11-18",
    });
    expect(p1?.score).toBe(200);
    expect(p1?.won).toBe(true);
    expect(p1?.metadata).toEqual({ points: 200, correct: 1 });
    expect(p1?.notation).toBe("t200:W200/L0/L0/L0/L0");

    const zeroLoss = `boxofficega.me
March 3, 2000
❌ 0
❌ 0
❌ 0
❌ 0
❌ 0
🏆 0`;
    const p2 = boxofficegameGame.parse(zeroLoss, {
      fallbackDate: "2026-11-18",
    });
    expect(p2?.score).toBe(0);
    expect(p2?.won).toBe(false);
    expect(p2?.notation).toBe("t0:L0/L0/L0/L0/L0");
  });

  it("rejects unrelated text and malformed notations", () => {
    expect(
      boxofficegameGame.parse("Wordle 1,245 3/6\n\n🟩🟩🟩🟩🟩"),
    ).toBeNull();
    expect(boxofficegameGame.parse("boxofficega.me\nMay 17, 1991")).toBeNull();
    expect(boxofficegameGame.decodeNotation("bad")).toBeNull();
    expect(
      boxofficegameGame.decodeNotation("t830:W200/W180/L0/W150/W200", 2),
    ).toBeNull();
  });
});
