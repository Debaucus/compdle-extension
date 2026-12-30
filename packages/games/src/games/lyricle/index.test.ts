import { describe, expect, it } from "vitest";
import { lyricleGame } from "./index.js";

describe("lyricleGame", () => {
  it("parses standard and high-contrast winning share text", () => {
    const sample =
      "#Lyricle #1705\n\n🟥🟨🟩⬜⬜⬜\n\nGuess the song by lyrics in this fun, daily challenge!\n\nhttps://lyricle.app";
    const parsed = lyricleGame.parse(sample);
    expect(parsed).not.toBeNull();
    expect(parsed?.puzzleNumber).toBe(1705);
    expect(parsed?.puzzleDate).toBe("2026-12-24");
    expect(parsed?.won).toBe(true);
    expect(parsed?.score).toBe(3);
    expect(parsed?.notation).toBe("lyr3/6:RYGWWW");
    expect(lyricleGame.decodeNotation(parsed!.notation, 1)?.summaryLabel).toBe(
      "3/6",
    );

    const hc = lyricleGame.parse("#Lyricle #1\n\n🟦🟧⬛⬛⬛⬛\n\nhttps://lyricle.app");
    expect(hc?.puzzleDate).toBe("2022-04-25");
    expect(hc?.score).toBe(2);
    expect(hc?.notation).toBe("lyr2/6:RGWWWW");
  });

  it("parses loss share text", () => {
    const loss = lyricleGame.parse(
      "#Lyricle #100\n\n🟥⬛🟥🟨🟥⬛\n\nhttps://lyricle.app",
    );
    expect(loss?.won).toBe(false);
    expect(loss?.score).toBe(7);
    expect(loss?.notation).toBe("lyrX/6:RWRYRW");
  });
});
