import { describe, expect, it } from "vitest";
import { travleGame } from "./index.js";

describe("travleGame parser", () => {
  it("parses a perfect winning Travle share for current puzzle date", () => {
    const sample = `#travle #1435 +0 (Perfect)
✅🟩🟩✅
https://travle.earth`;

    const parsed = travleGame.parse(sample);
    expect(parsed).not.toBeNull();
    expect(parsed?.gameSlug).toBe("travle");
    expect(parsed?.puzzleNumber).toBe(1435);
    expect(parsed?.puzzleDate).toBe("2026-11-18");
    expect(parsed?.score).toBe(0);
    expect(parsed?.maxScore).toBe(10);
    expect(parsed?.won).toBe(true);
    expect(parsed?.summaryLabel).toBe("+0 (Perfect)");
    expect(parsed?.metadata).toEqual({
      extraGuesses: 0,
      perfect: true,
      hints: 0,
    });
    expect(parsed?.notation).toBe("W0ph0:CGGC");
    expect(parsed?.grid).toEqual(["✅🟩🟩✅"]);

    const decoded = travleGame.decodeNotation(parsed!.notation);
    expect(decoded).toEqual({
      summaryLabel: "+0 (Perfect)",
      grid: ["✅🟩🟩✅"],
      metadata: { extraGuesses: 0, perfect: true, hints: 0 },
    });
  });

  it("parses a winning Travle share with extra guesses and hint", () => {
    const sample = `#travle #1435 +2 (1 hint)
✅🟩🟧🟥🟩✅`;

    const parsed = travleGame.parse(sample);
    expect(parsed).not.toBeNull();
    expect(parsed?.won).toBe(true);
    expect(parsed?.score).toBe(2);
    expect(parsed?.summaryLabel).toBe("+2 (1 hint)");
    expect(parsed?.metadata).toEqual({
      extraGuesses: 2,
      perfect: false,
      hints: 1,
    });
    expect(parsed?.notation).toBe("W2h1:CGORGC");

    const decoded = travleGame.decodeNotation(parsed!.notation);
    expect(decoded?.summaryLabel).toBe("+2 (1 hint)");
  });

  it("parses a losing Travle share", () => {
    const sample = `#travle #1435 (2 away)
🟩🟧🟥⬛🟥`;

    const parsed = travleGame.parse(sample);
    expect(parsed).not.toBeNull();
    expect(parsed?.won).toBe(false);
    expect(parsed?.score).toBe(12);
    expect(parsed?.summaryLabel).toBe("X (2 away)");
    expect(parsed?.metadata).toEqual({
      away: 2,
      perfect: false,
      hints: 0,
    });
    expect(parsed?.notation).toBe("X2h0:GORBR");

    const decoded = travleGame.decodeNotation(parsed!.notation);
    expect(decoded?.summaryLabel).toBe("X (2 away)");
  });

  it("maps puzzle #1465 to 2026-12-18", () => {
    const parsed = travleGame.parse(`#travle #1465 +0 (Perfect)\n✅🟩🟩✅`);
    expect(parsed?.puzzleNumber).toBe(1465);
    expect(parsed?.puzzleDate).toBe("2026-12-18");
  });

  it("returns null for unrelated text or malformed notations", () => {
    expect(travleGame.parse("Wordle 1,245 3/6\n\n🟩🟩🟩🟩🟩")).toBeNull();
    expect(travleGame.parse("#travle #1435 +0 (Perfect)")).toBeNull();
    expect(travleGame.decodeNotation("W0ph0:ZZZZ")).toBeNull();
    expect(travleGame.decodeNotation("W0ph0:CGGC", 2)).toBeNull();
  });
});
