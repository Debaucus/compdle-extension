import { describe, expect, it } from "vitest";
import { vgbandleGame } from "./index.js";

describe("vgbandleGame", () => {
  it("parses winning share text", () => {
    const sample =
      "VGBandle #929 3/6\n🟥🟨🟩⬛⬛⬛\nFound: 12/15 (80%)\nCurrent Streak: 4 (max 7)\n#VGBandle #Bandle #Wordle\n\nhttps://vgbandle.app/";
    const parsed = vgbandleGame.parse(sample);
    expect(parsed).not.toBeNull();
    expect(parsed?.puzzleNumber).toBe(929);
    expect(parsed?.puzzleDate).toBe("2026-12-24");
    expect(parsed?.won).toBe(true);
    expect(parsed?.score).toBe(3);
    expect(parsed?.notation).toBe("vgb3/6:RYGBBB");
    expect(vgbandleGame.decodeNotation(parsed!.notation, 1)?.summaryLabel).toBe(
      "3/6",
    );
  });

  it("parses puzzle #1 and loss", () => {
    const loss = vgbandleGame.parse(
      "VGBandle #1 X/6\n🟥🟥🟨🟥🟨🟥\n#VGBandle #Bandle #Wordle\n\nhttps://vgbandle.app/",
    );
    expect(loss?.puzzleDate).toBe("2024-06-09");
    expect(loss?.won).toBe(false);
    expect(loss?.score).toBe(7);
    expect(loss?.notation).toBe("vgbX/6:RRYRYR");
  });
});
