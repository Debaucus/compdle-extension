import { describe, expect, it } from "vitest";
import { formatNativeShareText } from "../../nativeShare.js";
import { cine2nerdleGame } from "./index.js";

describe("cine2nerdleGame parser", () => {
  it("parses a live CineNerdle Critical share and roundtrips notation & nativeShare", () => {
    const sample = `CineNerdle #1477
Reviews: -2
Metrics: -1
Incorrect: -1
Final Score: 16/20

www.cinenerdle.app`;

    const parsed = cine2nerdleGame.parse(sample);
    expect(parsed).not.toBeNull();
    expect(parsed?.gameSlug).toBe("cine2nerdle");
    expect(parsed?.puzzleNumber).toBe(1477);
    expect(parsed?.puzzleDate).toBe("2026-11-18");
    expect(parsed?.score).toBe(16);
    expect(parsed?.maxScore).toBe(20);
    expect(parsed?.won).toBe(true);
    expect(parsed?.summaryLabel).toBe("16/20");
    expect(parsed?.grid).toEqual([
      "Reviews: -2",
      "Metrics: -1",
      "Incorrect: -1",
    ]);
    expect(parsed?.metadata).toEqual({
      points: 16,
      maxPoints: 20,
      reviewsPenalty: 2,
      metricsPenalty: 1,
      incorrectPenalty: 1,
    });
    expect(parsed?.notation).toBe("s16/20:r2-m1-i1");

    const decoded = cine2nerdleGame.decodeNotation(parsed!.notation);
    expect(decoded).toEqual({
      summaryLabel: "16/20",
      grid: ["Reviews: -2", "Metrics: -1", "Incorrect: -1"],
      metadata: {
        points: 16,
        maxPoints: 20,
        reviewsPenalty: 2,
        metricsPenalty: 1,
        incorrectPenalty: 1,
      },
    });

    const native = formatNativeShareText(parsed!);
    const reparsed = cine2nerdleGame.parse(native);
    expect(reparsed?.notation).toBe(parsed?.notation);
  });

  it("parses perfect 20/20 and 0/20 loss shares", () => {
    const perfect = `Cine2Nerdle Critical #1477
Reviews: -0
Metrics: -0
Incorrect: -0
Final Score: 20/20
www.cinenerdle2.app`;
    const p1 = cine2nerdleGame.parse(perfect);
    expect(p1?.score).toBe(20);
    expect(p1?.won).toBe(true);
    expect(p1?.notation).toBe("s20/20:r0-m0-i0");

    const loss = `CineNerdle #1477
Reviews: -10
Metrics: -5
Incorrect: -5
Final Score: 0/20`;
    const p2 = cine2nerdleGame.parse(loss);
    expect(p2?.score).toBe(0);
    expect(p2?.won).toBe(false);
    expect(p2?.notation).toBe("s0/20:r10-m5-i5");
  });

  it("rejects Original/Reversal CineNerdle grid shares and malformed notations", () => {
    const originalMode = `CineNerdle #1477
🎬🎬🎬🎬
Swaps: 8
www.cinenerdle.app`;
    expect(cine2nerdleGame.parse(originalMode)).toBeNull();
    expect(cine2nerdleGame.parse("Wordle 1,245 3/6\n\n🟩🟩🟩🟩🟩")).toBeNull();
    expect(cine2nerdleGame.decodeNotation("s25/20:r0-m0-i0")).toBeNull();
    expect(cine2nerdleGame.decodeNotation("s16/20:r2-m1-i1", 2)).toBeNull();
  });
});
