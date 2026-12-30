import { describe, expect, it } from "vitest";
import { contextoGame } from "./index.js";

describe("contextoGame parser", () => {
  it("parses a standard winning Contexto share for current puzzle date", () => {
    const sample = `I played contexto.me #1523 and got it in 24 guesses.

🟩🟩 4
🟨🟨🟨 7
🟥🟥🟥🟥🟥🟥 13`;

    const parsed = contextoGame.parse(sample);
    expect(parsed).not.toBeNull();
    expect(parsed?.gameSlug).toBe("contexto");
    expect(parsed?.puzzleNumber).toBe(1523);
    expect(parsed?.puzzleDate).toBe("2026-11-18");
    expect(parsed?.score).toBe(24);
    expect(parsed?.maxScore).toBe(200);
    expect(parsed?.won).toBe(true);
    expect(parsed?.summaryLabel).toBe("24 guesses");
    expect(parsed?.metadata).toEqual({ guesses: 24, hints: 0 });
    expect(parsed?.notation).toBe("W24h0:G2x4/Y3x7/R6x13");
    expect(parsed?.grid).toEqual([
      "🟩🟩 4",
      "🟨🟨🟨 7",
      "🟥🟥🟥🟥🟥🟥 13",
    ]);

    const decoded = contextoGame.decodeNotation(parsed!.notation);
    expect(decoded).toEqual({
      summaryLabel: "24 guesses",
      grid: ["🟩🟩 4", "🟨🟨🟨 7", "🟥🟥🟥🟥🟥🟥 13"],
      metadata: { guesses: 24, hints: 0 },
    });
  });

  it("parses a winning Contexto share with hints", () => {
    const sample = `I played contexto.me #1523 and got it in 18 guesses and 2 hints.

🟩🟩🟩 5
🟨🟨 6
🟥🟥🟥 7`;

    const parsed = contextoGame.parse(sample);
    expect(parsed).not.toBeNull();
    expect(parsed?.won).toBe(true);
    expect(parsed?.score).toBe(18);
    expect(parsed?.summaryLabel).toBe("18 (2 hints)");
    expect(parsed?.metadata).toEqual({ guesses: 18, hints: 2 });
    expect(parsed?.notation).toBe("W18h2:G3x5/Y2x6/R3x7");

    const decoded = contextoGame.decodeNotation(parsed!.notation);
    expect(decoded?.summaryLabel).toBe("18 (2 hints)");
  });

  it("parses a gave-up Contexto share", () => {
    const sample = `I played contexto.me #1523 and gave up in 15 guesses and 1 hint.

🟩 1
🟨🟨 4
🟥🟥🟥🟥 10`;

    const parsed = contextoGame.parse(sample);
    expect(parsed).not.toBeNull();
    expect(parsed?.won).toBe(false);
    expect(parsed?.score).toBe(15);
    expect(parsed?.summaryLabel).toBe("X (15 guesses, 1 hint)");
    expect(parsed?.metadata).toEqual({ guesses: 15, hints: 1 });
    expect(parsed?.notation).toBe("X15h1:G1x1/Y2x4/R4x10");

    const decoded = contextoGame.decodeNotation(parsed!.notation);
    expect(decoded?.summaryLabel).toBe("X (15 guesses, 1 hint)");
  });

  it("returns null for unrelated text or malformed notations", () => {
    expect(contextoGame.parse("Wordle 1,245 3/6\n\n🟩🟩🟩🟩🟩")).toBeNull();
    expect(
      contextoGame.parse("I played contexto.me #1523 and got it in 5 guesses."),
    ).toBeNull();
    expect(contextoGame.decodeNotation("W24h0:Z2x4")).toBeNull();
    expect(contextoGame.decodeNotation("W24h0:G50x4")).toBeNull();
    expect(contextoGame.decodeNotation("W24h0:G2x4", 2)).toBeNull();
  });
});
