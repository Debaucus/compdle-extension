import { describe, expect, it } from "vitest";
import { formatNativeShareText } from "../../nativeShare.js";
import { foodguessrGame } from "./index.js";

describe("foodguessrGame parser", () => {
  it("parses standard FoodGuessr Daily share and roundtrips notation & nativeShare", () => {
    const sample = `I got 12,450 on the FoodGuessr Daily!

That's 1,230 points above today's average! 🎉

🌕🌕🌕🌕🌗 4,500 (Round 1)
🌕🌕🌕🌗🌑 2,950 (Round 2)
🌕🌕🌕🌕🌕 5,000 (Round 3) 💯

Nov 18, 2026
Play here: https://www.foodguessr.com/`;

    const parsed = foodguessrGame.parse(sample);
    expect(parsed).not.toBeNull();
    expect(parsed?.gameSlug).toBe("foodguessr");
    expect(parsed?.puzzleDate).toBe("2026-11-18");
    expect(parsed?.puzzleNumber).toBe(1205);
    expect(parsed?.score).toBe(12450);
    expect(parsed?.maxScore).toBe(15000);
    expect(parsed?.won).toBe(true);
    expect(parsed?.summaryLabel).toBe("12,450/15,000");
    expect(parsed?.grid).toEqual([
      "🌕🌕🌕🌕🌗 4,500 (Round 1)",
      "🌕🌕🌕🌗🌑 2,950 (Round 2)",
      "🌕🌕🌕🌕🌕 5,000 (Round 3) 💯",
    ]);
    expect(parsed?.metadata).toEqual({
      points: 12450,
      rounds: [4500, 2950, 5000],
    });
    expect(parsed?.notation).toBe("t12450:44442:4500/44420:2950/44444:5000");

    const decoded = foodguessrGame.decodeNotation(parsed!.notation);
    expect(decoded).toEqual({
      summaryLabel: "12,450/15,000",
      grid: parsed!.grid,
      metadata: { points: 12450, rounds: [4500, 2950, 5000] },
    });

    const native = formatNativeShareText(parsed!);
    const reparsed = foodguessrGame.parse(native);
    expect(reparsed?.notation).toBe(parsed?.notation);
  });

  it("parses compact Discord format and Daily Double shares", () => {
    const compact = `FoodGuessr - Nov 18, 2026 UTC
🌕🌕🌕🌕🌗 4,500 ⋅ Round 1
🌕🌕🌕🌗🌑 3,450 ⋅ Round 2
🌕🌕🌕🌕🌕 5,000 ⋅ Round 3 💯
Total score: 12,950/15,000
Play here: https://www.foodguessr.com/`;

    const p1 = foodguessrGame.parse(compact);
    expect(p1?.score).toBe(12950);
    expect(p1?.puzzleDate).toBe("2026-11-18");
    expect(p1?.notation).toBe("t12950:44442:4500/44420:3450/44444:5000");

    const dailyDouble = `I got 14,100 on the FoodGuessr Daily Double!

+500 from last time! 📈

🌕🌕🌕🌕🌖 4,600 (Round 1) — was 4,100
🌕🌕🌕🌕🌖 4,500 (Round 2) — was 4,500
🌕🌕🌕🌕🌕 5,000 (Round 3) 💯 — was 5,000

Nov 18, 2026
Play here: https://www.foodguessr.com/`;

    const p2 = foodguessrGame.parse(dailyDouble);
    expect(p2?.score).toBe(14100);
    expect(p2?.puzzleDate).toBe("2026-11-18");
  });

  it("rejects Plate-Off, Cuisine Match, unrelated text, and malformed notations", () => {
    expect(
      foodguessrGame.parse(
        "I got 4/5 on today's FoodGuessr Plate-Off!\n\n✅✅❌✅✅\n\nNov 18, 2026",
      ),
    ).toBeNull();
    expect(
      foodguessrGame.parse(
        "I got 8,500 on today's FoodGuessr Cuisine Match!\n\n✅🟨❌\n\nNov 18, 2026",
      ),
    ).toBeNull();
    expect(foodguessrGame.parse("Wordle 1,245 3/6\n\n🟩🟩🟩🟩🟩")).toBeNull();
    expect(foodguessrGame.decodeNotation("t16000:44444:5000/44444:5000/44444:5000")).toBeNull();
    expect(foodguessrGame.decodeNotation("t12450:44442:4500/44420:2950/44444:5000", 2)).toBeNull();
  });
});
