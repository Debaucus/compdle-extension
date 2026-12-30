import { describe, expect, it } from "vitest";
import { formatNativeShareText } from "../../nativeShare.js";
import { tiltanicGame } from "./index.js";

describe("tiltanicGame parser", () => {
  it("parses a daily course share and roundtrips notation and native share", () => {
    const sample = `I passed 14 gates on Tiltanic course #85. That beats 78% of players.
Can you pass 15?
https://tiltanic.com/`;
    const parsed = tiltanicGame.parse(sample);
    expect(parsed).not.toBeNull();
    expect(parsed?.gameSlug).toBe("tiltanic");
    expect(parsed?.puzzleNumber).toBe(85);
    expect(parsed?.puzzleDate).toBe("2026-12-23");
    expect(parsed?.score).toBe(14);
    expect(parsed?.won).toBe(true);
    expect(parsed?.notation).toBe("tl14");

    const native = formatNativeShareText({
      gameSlug: "tiltanic",
      puzzleNumber: parsed!.puzzleNumber,
      puzzleDate: parsed!.puzzleDate,
      score: parsed!.score,
      maxScore: parsed!.maxScore,
      won: parsed!.won,
      notation: parsed!.notation,
      notationVersion: 1,
    });
    const reparsed = tiltanicGame.parse(native);
    expect(reparsed?.puzzleNumber).toBe(85);
    expect(reparsed?.score).toBe(14);
  });

  it("handles singular gate and launch date #1", () => {
    const parsed = tiltanicGame.parse(
      `I passed 1 gate on Tiltanic course #1.\nCan you pass 2?\nhttps://tiltanic.com/`,
    );
    expect(parsed?.puzzleDate).toBe("2026-09-30");
    expect(parsed?.score).toBe(1);
    expect(parsed?.summaryLabel).toBe("1 gate");
  });

  it("rejects non-course Tiltanic text and invalid notation", () => {
    expect(
      tiltanicGame.parse("I passed 5 gates in Tiltanic. Can you pass 6?"),
    ).toBeNull();
    expect(tiltanicGame.decodeNotation("tl-1")).toBeNull();
  });
});
