import { describe, expect, it } from "vitest";
import { swiftleGame } from "./index.js";

describe("swiftleGame", () => {
  it("parses winning share text including Hard Mode", () => {
    const sample =
      "Swiftle #1745\n\n🎯 Hard Mode\n🔊⬛🟨🟩⬜⬜⬜\n\nhttps://techyonic.co/swiftle";
    const parsed = swiftleGame.parse(sample);
    expect(parsed).not.toBeNull();
    expect(parsed?.puzzleNumber).toBe(1745);
    expect(parsed?.puzzleDate).toBe("2026-12-24");
    expect(parsed?.won).toBe(true);
    expect(parsed?.score).toBe(3);
    expect(parsed?.metadata.hardMode).toBe(true);
    expect(parsed?.notation).toBe("swl3/6:BYGWWWh");
    expect(swiftleGame.decodeNotation(parsed!.notation, 1)?.summaryLabel).toBe(
      "3/6",
    );
  });

  it("parses puzzle #1 and loss", () => {
    const loss = swiftleGame.parse(
      "Swiftle #1\n\n🔇⬛⬛🟥🟨🟥⬛\n\nhttps://techyonic.co/swiftle",
    );
    expect(loss?.puzzleDate).toBe("2022-03-16");
    expect(loss?.won).toBe(false);
    expect(loss?.score).toBe(7);
    expect(loss?.notation).toBe("swlX/6:BBRYRB");
  });
});
