import { describe, expect, it } from "vitest";
import { reheardleGame } from "./index.js";

describe("reheardleGame", () => {
  it("parses winning share text", () => {
    const sample =
      "ReHeardle original #54\n\n🔉⬛🟨🟩⬜⬜⬜\n\n#ReHeardle @ReHeardle\n\nhttps://reheardle.com";
    const parsed = reheardleGame.parse(sample);
    expect(parsed).not.toBeNull();
    expect(parsed?.puzzleNumber).toBe(54);
    expect(parsed?.puzzleDate).toBe("2026-12-24");
    expect(parsed?.won).toBe(true);
    expect(parsed?.score).toBe(3);
    expect(parsed?.notation).toBe("rhd3/6:BYGWWW");
    expect(
      reheardleGame.decodeNotation(parsed!.notation, 1)?.summaryLabel,
    ).toBe("3/6");
  });

  it("parses puzzle #1 and loss", () => {
    const loss = reheardleGame.parse(
      "ReHeardle original #1\n\n🔇⬛⬛🟥🟨🟥⬛\n\n#ReHeardle @ReHeardle\n\nhttps://reheardle.com",
    );
    expect(loss?.puzzleDate).toBe("2026-11-01");
    expect(loss?.won).toBe(false);
    expect(loss?.score).toBe(7);
    expect(loss?.notation).toBe("rhdX/6:BBRYRB");
  });
});
