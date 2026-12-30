import { describe, expect, it } from "vitest";
import { pernightGame } from "./index.js";

describe("pernight parser", () => {
  it("parses winning Per Night share text with offPct", () => {
    const sample = "PER NIGHT #96 — 4/6 · 2.5% off\n⬜🟧🟨🟩⬛⬛\npernight.app";
    const parsed = pernightGame.parse(sample);
    expect(parsed).not.toBeNull();
    expect(parsed?.puzzleNumber).toBe(96);
    expect(parsed?.puzzleDate).toBe("2026-11-18");
    expect(parsed?.score).toBe(4);
    expect(parsed?.won).toBe(true);
    expect(parsed?.summaryLabel).toBe("4/6 · 2.5% off");
    expect(parsed?.notation).toBe("pn4/6:WOYGBB:o25");
    const decoded = pernightGame.decodeNotation(parsed!.notation);
    expect(decoded?.summaryLabel).toBe("4/6 · 2.5% off");
    expect(decoded?.grid).toEqual(["⬜🟧🟨🟩⬛⬛"]);
  });
});
