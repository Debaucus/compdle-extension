import { describe, expect, it } from "vitest";
import { dialedshapeGame } from "./index.js";

describe("dialedshapeGame", () => {
  it("parses Shape Daily share text", () => {
    const sample =
      "Shape Daily — Dec 24\n42.50/50 🟩🟩🟨🟩🟨\nhttps://dialed.gg/shape";
    const parsed = dialedshapeGame.parse(sample, {
      fallbackDate: "2026-12-24",
    });
    expect(parsed).not.toBeNull();
    expect(parsed?.puzzleDate).toBe("2026-12-24");
    expect(parsed?.score).toBe(42.5);
    expect(parsed?.maxScore).toBe(50);
    expect(parsed?.notation).toBe("dsh4250/50:GGYGY");
    expect(
      dialedshapeGame.decodeNotation(parsed!.notation, 1)?.summaryLabel,
    ).toBe("42.50/50");
  });
});
