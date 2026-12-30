import { describe, expect, it } from "vitest";
import { musicvidleGame } from "./index.js";

describe("musicvidleGame", () => {
  it("parses winning share text", () => {
    const sample =
      "#MusicVidle 1702\n\n⚫🟡🟢⚪⚪⚪\n\n▶️ play at MusicVidle.com";
    const parsed = musicvidleGame.parse(sample);
    expect(parsed).not.toBeNull();
    expect(parsed?.puzzleNumber).toBe(1702);
    expect(parsed?.puzzleDate).toBe("2026-12-24");
    expect(parsed?.won).toBe(true);
    expect(parsed?.score).toBe(3);
    expect(parsed?.notation).toBe("mvd3/6:BYGWWW");
    expect(
      musicvidleGame.decodeNotation(parsed!.notation, 1)?.summaryLabel,
    ).toBe("3/6");
  });

  it("parses puzzle #1 and loss", () => {
    const loss = musicvidleGame.parse(
      "#MusicVidle 1\n\n🔴⚫🟡🔴🔴⚫\n\n▶️ play at MusicVidle.com",
    );
    expect(loss?.puzzleDate).toBe("2022-04-28");
    expect(loss?.won).toBe(false);
    expect(loss?.score).toBe(7);
    expect(loss?.notation).toBe("mvdX/6:RBYRRB");
  });
});
