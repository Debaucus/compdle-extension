import { describe, expect, it } from "vitest";
import { songswipeGame } from "./index.js";

describe("songswipeGame", () => {
  it("parses SongSwipe daily share text", () => {
    const sample = "#Songswipe #1131 🙈\n🟩🟥🟩🟩🟩\n🟩🟩🟩⬛⬛\n❤️❤️💔 - 8/10";
    const parsed = songswipeGame.parse(sample);
    expect(parsed).not.toBeNull();
    expect(parsed?.puzzleNumber).toBe(1131);
    expect(parsed?.puzzleDate).toBe("2026-12-24");
    expect(parsed?.won).toBe(true);
    expect(parsed?.score).toBe(8);
    expect(parsed?.metadata.lives).toBe(2);
    expect(parsed?.metadata.blurryCover).toBe(true);
    expect(parsed?.notation).toBe("ssw8/10:2b:GRGGG/GGGBB");
    expect(
      songswipeGame.decodeNotation(parsed!.notation, 1)?.summaryLabel,
    ).toBe("8/10");
  });

  it("parses puzzle #1 and 0/10 score", () => {
    const zero = songswipeGame.parse(
      "#Songswipe #1\n🟥🟥🟥⬛⬛\n⬛⬛⬛⬛⬛\n💔💔💔 - 0/10",
    );
    expect(zero?.puzzleDate).toBe("2023-11-20");
    expect(zero?.won).toBe(false);
    expect(zero?.score).toBe(0);
    expect(zero?.notation).toBe("ssw0/10:0:RRRBB/BBBBB");
  });
});
