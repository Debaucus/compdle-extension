import { describe, expect, it } from "vitest";
import { lawndleGame } from "./index.js";

describe("lawndleGame", () => {
  it("parses perfect route share text", () => {
    const sample =
      "Lawndle #143\n🚜 18 steps · ⭐ Perfect route!\nhttps://johalloran.dev/lawndle/";
    const parsed = lawndleGame.parse(sample);
    expect(parsed).not.toBeNull();
    expect(parsed?.puzzleNumber).toBe(143);
    expect(parsed?.puzzleDate).toBe("2026-12-24");
    expect(parsed?.won).toBe(true);
    expect(parsed?.score).toBe(18);
    expect(parsed?.notation).toBe("lwn18p");
    expect(lawndleGame.decodeNotation(parsed!.notation, 1)?.summaryLabel).toBe(
      "18 steps",
    );
  });

  it("parses puzzle #1 and off-best route", () => {
    const p1 = lawndleGame.parse(
      "Lawndle #1\n🚜 22 steps · 🏁 3 off the best route\nhttps://johalloran.dev/lawndle/",
    );
    expect(p1?.puzzleDate).toBe("2026-08-04");
    expect(p1?.score).toBe(22);
    expect(p1?.notation).toBe("lwn22:+3");
  });
});
