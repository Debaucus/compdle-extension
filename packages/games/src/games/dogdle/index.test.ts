import { describe, expect, it } from "vitest";
import { dogdleGame } from "./index.js";

describe("dogdleGame", () => {
  it("parses winning share text", () => {
    const sample =
      "DOGDLE #722\nWon in 3\n⬛🟨⬛⬛🟨\n🟨🟩⬛🟩🟨\n🟩🟩🟩🟩🟩\ndogdle.org/?s=share";
    const parsed = dogdleGame.parse(sample);
    expect(parsed).not.toBeNull();
    expect(parsed?.puzzleNumber).toBe(722);
    expect(parsed?.puzzleDate).toBe("2026-12-24");
    expect(parsed?.won).toBe(true);
    expect(parsed?.score).toBe(3);
    expect(parsed?.notation).toBe("dgl3:BYBBY/YGBGY/GGGGG");
    expect(dogdleGame.decodeNotation(parsed!.notation, 1)?.summaryLabel).toBe(
      "3 guesses",
    );
  });

  it("parses puzzle #1 and loss", () => {
    const loss = dogdleGame.parse(
      "DOGDLE #1\nLost\n⬛🟨⬛⬛⬛\n⬛⬛🟨⬛⬛\ndogdle.org/?s=share",
    );
    expect(loss?.puzzleDate).toBe("2025-01-02");
    expect(loss?.won).toBe(false);
    expect(loss?.notation).toBe("dglX:BYBBB/BBYBB");
  });
});
