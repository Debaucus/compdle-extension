import { describe, expect, it } from "vitest";
import { framedGame } from "./index.js";

describe("framedGame parser", () => {
  it("parses a standard winning Framed share for current puzzle date", () => {
    const sample = `Framed #1714
🎥 🟥 🟥 🟩 ⬛ ⬛ ⬛

https://framed.wtf`;

    const parsed = framedGame.parse(sample);
    expect(parsed).not.toBeNull();
    expect(parsed?.gameSlug).toBe("framed");
    expect(parsed?.puzzleNumber).toBe(1714);
    expect(parsed?.puzzleDate).toBe("2026-11-18");
    expect(parsed?.score).toBe(3);
    expect(parsed?.maxScore).toBe(6);
    expect(parsed?.won).toBe(true);
    expect(parsed?.summaryLabel).toBe("3/6");
    expect(parsed?.metadata).toEqual({ attempts: 3 });
    expect(parsed?.notation).toBe("RRGBBB");
    expect(parsed?.grid).toEqual(["🎥 🟥 🟥 🟩 ⬛ ⬛ ⬛"]);

    const decoded = framedGame.decodeNotation(parsed!.notation);
    expect(decoded).toEqual({
      summaryLabel: "3/6",
      grid: ["🎥 🟥 🟥 🟩 ⬛ ⬛ ⬛"],
      metadata: { attempts: 3 },
    });
  });

  it("parses a losing Framed share without spaces between squares", () => {
    const sample = `Framed #1714
🎥🟥🟥🟥🟥🟥🟥`;

    const parsed = framedGame.parse(sample);
    expect(parsed).not.toBeNull();
    expect(parsed?.puzzleNumber).toBe(1714);
    expect(parsed?.won).toBe(false);
    expect(parsed?.score).toBe(7);
    expect(parsed?.summaryLabel).toBe("X/6");
    expect(parsed?.metadata).toEqual({ attempts: 6 });
    expect(parsed?.notation).toBe("RRRRRR");
    expect(parsed?.grid).toEqual(["🎥 🟥 🟥 🟥 🟥 🟥 🟥"]);
  });

  it("returns null for unrelated text or malformed notations", () => {
    expect(framedGame.parse("Wordle 1,245 3/6\n\n🟩🟩🟩🟩🟩")).toBeNull();
    expect(framedGame.parse("Framed #1714\n🎥 🟥 🟥")).toBeNull();
    expect(framedGame.decodeNotation("RRGBB")).toBeNull();
    expect(framedGame.decodeNotation("RRGBBB", 2)).toBeNull();
  });
});
