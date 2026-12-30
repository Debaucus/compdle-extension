import { describe, expect, it } from "vitest";
import { nerdleGame } from "./index.js";

describe("nerdleGame parser", () => {
  it("parses a standard winning Nerdle share for current puzzle date", () => {
    const sample = `nerdlegame 1764 3/6

⬛🟪⬛🟩⬛🟪🟪⬛
🟪🟩🟪🟩⬛🟩🟪🟩
🟩🟩🟩🟩🟩🟩🟩🟩`;

    const parsed = nerdleGame.parse(sample);
    expect(parsed).not.toBeNull();
    expect(parsed?.gameSlug).toBe("nerdle");
    expect(parsed?.puzzleNumber).toBe(1764);
    expect(parsed?.puzzleDate).toBe("2026-11-18");
    expect(parsed?.score).toBe(3);
    expect(parsed?.maxScore).toBe(6);
    expect(parsed?.won).toBe(true);
    expect(parsed?.summaryLabel).toBe("3/6");
    expect(parsed?.metadata).toEqual({ attempts: 3 });
    expect(parsed?.notation).toBe("3:BPBGBPPB/PGPGBGPG/GGGGGGGG");
    expect(parsed?.grid).toEqual([
      "⬛🟪⬛🟩⬛🟪🟪⬛",
      "🟪🟩🟪🟩⬛🟩🟪🟩",
      "🟩🟩🟩🟩🟩🟩🟩🟩",
    ]);

    const decoded = nerdleGame.decodeNotation(parsed!.notation);
    expect(decoded).toEqual({
      summaryLabel: "3/6",
      grid: parsed?.grid,
      metadata: { attempts: 3 },
    });
  });

  it("parses a losing Nerdle share", () => {
    const sample = `nerdlegame 1764 X/6

⬛⬛🟪⬛🟩⬛⬛⬛
⬛🟪⬛🟩🟩⬛🟪⬛
🟪⬛🟩🟩🟩⬛⬛🟪
🟩🟩🟩🟩🟩⬛🟪⬛
🟩🟩🟩🟩🟩🟪⬛⬛
🟩🟩🟩🟩🟩🟩⬛⬛`;

    const parsed = nerdleGame.parse(sample);
    expect(parsed).not.toBeNull();
    expect(parsed?.puzzleNumber).toBe(1764);
    expect(parsed?.won).toBe(false);
    expect(parsed?.score).toBe(7);
    expect(parsed?.summaryLabel).toBe("X/6");
    expect(parsed?.metadata).toEqual({ attempts: 6 });
    expect(parsed?.grid).toHaveLength(6);
  });

  it("returns null for unrelated text or malformed notations", () => {
    expect(nerdleGame.parse("Wordle 1,245 3/6\n\n🟩🟩🟩🟩🟩")).toBeNull();
    expect(nerdleGame.parse("nerdlegame 1764 3/6\n🟩🟩🟩🟩🟩")).toBeNull();
    expect(nerdleGame.decodeNotation("3:GGGGGGGG", 2)).toBeNull();
    expect(nerdleGame.decodeNotation("3:GGGGG")).toBeNull();
  });
});
