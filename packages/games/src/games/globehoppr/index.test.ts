import { describe, expect, it } from "vitest";
import { globehopprGame } from "./index.js";

describe("globehoppr parser", () => {
  it("parses GlobeHoppr daily share text and roundtrips notation", () => {
    const sample = [
      "GlobeHoppr Daily #213",
      "🟣🟣🔴🟢",
      "Jumps: 3 | Missed Guesses: 1 | Hints: 0",
      "Overall Score: 4 | Shortest Route: 3",
      "Can you beat my route?",
      "",
      "https://globehoppr.com/?d=2026-11-18",
    ].join("\n");

    const parsed = globehopprGame.parse(sample);
    expect(parsed).not.toBeNull();
    expect(parsed?.puzzleNumber).toBe(213);
    expect(parsed?.puzzleDate).toBe("2026-11-18");
    expect(parsed?.score).toBe(4);
    expect(parsed?.won).toBe(true);
    expect(parsed?.notation).toBe("ghp4/3:j3m1h0:PPRG");
    const decoded = globehopprGame.decodeNotation(parsed!.notation);
    expect(decoded?.summaryLabel).toBe("4 (par 3)");
    expect(decoded?.grid).toEqual(["🟣🟣🔴🟢"]);
  });
});
