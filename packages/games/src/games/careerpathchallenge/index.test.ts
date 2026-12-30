import { describe, expect, it } from "vitest";
import { formatNativeShareText } from "../../nativeShare.js";
import { careerpathchallengeGame } from "./index.js";

describe("careerpathchallengeGame parser", () => {
  it("parses Career Path Challenge win and loss shares", () => {
    const sample = `Career Path Challenge 902 3/6\n\n🔴🔴🟢\n\n#PlayFootballGames\nhttps://playfootball.games/career-path-challenge/`;
    const p = careerpathchallengeGame.parse(sample);
    expect(p).not.toBeNull();
    expect(p?.puzzleNumber).toBe(902);
    expect(p?.puzzleDate).toBe("2026-12-26");
    expect(p?.score).toBe(3);
    expect(p?.won).toBe(true);
    expect(p?.notation).toBe("cpc3/6:RRG");
    expect(careerpathchallengeGame.parse(formatNativeShareText(p!))?.notation).toBe(p?.notation);

    const loss = `Career Path Challenge 1.902 X/6*\n\n🔴🔴🔴🔴🔴🔴`;
    const pl = careerpathchallengeGame.parse(loss);
    expect(pl?.puzzleNumber).toBe(1902);
    expect(pl?.won).toBe(false);
    expect(pl?.score).toBe(7);
  });
});
