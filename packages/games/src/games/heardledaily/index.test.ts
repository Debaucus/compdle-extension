import { describe, expect, it } from "vitest";
import { heardledailyGame } from "./index.js";

describe("heardledailyGame", () => {
  it("parses winning share text", () => {
    const sample =
      "Heardle • 2026-12-24\n3/6\n🔊 ⬛🟥🟩⬜⬜⬜\n\nhttps://www.heardle.info/daily/\n#Heardle";
    const parsed = heardledailyGame.parse(sample);
    expect(parsed).not.toBeNull();
    expect(parsed?.puzzleDate).toBe("2026-12-24");
    expect(parsed?.puzzleNumber).toBe(20261224);
    expect(parsed?.won).toBe(true);
    expect(parsed?.score).toBe(3);
    expect(parsed?.notation).toBe("hdi3/6:BRGWWW");
    expect(
      heardledailyGame.decodeNotation(parsed!.notation, 1)?.summaryLabel,
    ).toBe("3/6");
  });

  it("parses loss share text", () => {
    const loss = heardledailyGame.parse(
      "Heardle • 2026-12-24\nX/6\n🔊 ⬛⬛🟥🟥⬛🟥\n\nhttps://www.heardle.info/daily/\n#Heardle",
    );
    expect(loss?.won).toBe(false);
    expect(loss?.score).toBe(7);
    expect(loss?.notation).toBe("hdiX/6:BBRRBR");
  });
});
