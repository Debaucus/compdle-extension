import { describe, expect, it } from "vitest";
import { rippleGame } from "./index.js";

describe("ripple parser", () => {
  it("parses Ripple share text and roundtrips notation", () => {
    const sample =
      "Ripple #324 🌊\nEvent 1: ✅\nEvent 2: 🟡 (hint)\nEvent 3: ✅\nScore: 250 points 💡\n\nPlay at: https://ripplegame.app";
    const parsed = rippleGame.parse(sample);
    expect(parsed).not.toBeNull();
    expect(parsed?.puzzleNumber).toBe(324);
    expect(parsed?.puzzleDate).toBe("2026-11-18");
    expect(parsed?.score).toBe(250);
    expect(parsed?.won).toBe(true);
    expect(parsed?.notation).toBe("rp250:CYC");
    expect(rippleGame.decodeNotation(parsed!.notation)?.grid).toEqual([
      "Event 1: ✅",
      "Event 2: 🟡 (hint)",
      "Event 3: ✅",
    ]);
  });
});
