import { describe, expect, it } from "vitest";
import { formatNativeShareText } from "../../nativeShare.js";
import { squishybilliardsGame } from "./index.js";

describe("squishybilliardsGame parser", () => {
  it("parses a daily share with first-attempt sun and shot breakdown", () => {
    const sample = `🎱 Squishy Billiards #171 ☀️
Cleared in 6 shots

1: 🟠 🟡
3: 🟢🔄
6: 🔵

https://squishybilliards.com`;
    const parsed = squishybilliardsGame.parse(sample);
    expect(parsed).not.toBeNull();
    expect(parsed?.gameSlug).toBe("squishybilliards");
    expect(parsed?.puzzleNumber).toBe(171);
    expect(parsed?.puzzleDate).toBe("2026-12-23");
    expect(parsed?.score).toBe(6);
    expect(parsed?.won).toBe(true);
    expect(parsed?.notation).toBe("sq6f");

    const native = formatNativeShareText({
      gameSlug: "squishybilliards",
      puzzleNumber: parsed!.puzzleNumber,
      puzzleDate: parsed!.puzzleDate,
      score: parsed!.score,
      maxScore: parsed!.maxScore,
      won: parsed!.won,
      notation: parsed!.notation,
      notationVersion: 1,
    });
    const reparsed = squishybilliardsGame.parse(native);
    expect(reparsed?.puzzleNumber).toBe(171);
    expect(reparsed?.score).toBe(6);
    expect(reparsed?.notation).toBe("sq6f");
  });

  it("rejects custom maps and unrelated text", () => {
    expect(
      squishybilliardsGame.parse(
        `🎱 Squishy Billiards "Spiral Rack"\nCleared in 4 shots\n\nhttps://squishybilliards.com/play/abc`,
      ),
    ).toBeNull();
    expect(squishybilliardsGame.parse("Squishy Billiards is cool")).toBeNull();
    expect(squishybilliardsGame.decodeNotation("sq0")).toBeNull();
  });
});
