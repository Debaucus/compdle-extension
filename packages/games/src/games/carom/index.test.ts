import { describe, expect, it } from "vitest";
import { caromGame } from "./index.js";

describe("caromGame", () => {
  it("parses optimal Carom share text", () => {
    const sample = "Carom #327\n12 moves 🏆\n\nhttps://nerdcube.games/carom";
    const parsed = caromGame.parse(sample);
    expect(parsed).not.toBeNull();
    expect(parsed?.puzzleNumber).toBe(327);
    expect(parsed?.puzzleDate).toBe("2026-12-24");
    expect(parsed?.won).toBe(true);
    expect(parsed?.score).toBe(12);
    expect(parsed?.notation).toBe("crm12o");
    expect(caromGame.decodeNotation(parsed!.notation, 1)?.summaryLabel).toBe(
      "12 moves",
    );
  });

  it("parses puzzle #1 and non-optimal solve", () => {
    const p1 = caromGame.parse(
      "Carom #1\n15 moves ✅\n\nhttps://nerdcube.games/carom",
    );
    expect(p1?.puzzleDate).toBe("2026-02-01");
    expect(p1?.score).toBe(15);
    expect(p1?.notation).toBe("crm15w");
  });
});
