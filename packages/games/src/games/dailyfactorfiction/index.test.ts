import { describe, expect, it } from "vitest";
import { dailyfactorfictionGame } from "./index.js";

describe("dailyfactorfictionGame", () => {
  it("parses a correct Daily Fact or Fiction share", () => {
    const sample =
      "A penguin can hold its breath for up to 20 minutes.\n\n🟩 Fact or Fiction? 🟪\n\nI got it ✅ right on dailyfactorfiction.com/question/penguin-breath-2026-12-24";
    const parsed = dailyfactorfictionGame.parse(sample);
    expect(parsed).not.toBeNull();
    expect(parsed?.puzzleDate).toBe("2026-12-24");
    expect(parsed?.puzzleNumber).toBe(20261224);
    expect(parsed?.score).toBe(1);
    expect(parsed?.won).toBe(true);
    expect(parsed?.notation).toBe("dff1");
    expect(
      dailyfactorfictionGame.decodeNotation(parsed!.notation, 1)?.summaryLabel,
    ).toBe("Correct");
  });

  it("parses a wrong answer", () => {
    const sample =
      "Lightning never strikes the same place twice.\n\n🟩 Fact or Fiction? 🟪\n\nI got it ❌ wrong on dailyfactorfiction.com/question/lightning-2026-11-12";
    const parsed = dailyfactorfictionGame.parse(sample);
    expect(parsed?.puzzleDate).toBe("2026-11-12");
    expect(parsed?.score).toBe(0);
    expect(parsed?.won).toBe(false);
    expect(parsed?.notation).toBe("dff0");
    expect(parsed?.summaryLabel).toBe("Wrong");
  });
});
