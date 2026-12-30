import { describe, expect, it } from "vitest";
import { formatNativeShareText } from "../../nativeShare.js";
import { sizeitupGame } from "./index.js";

describe("sizeitupGame parser", () => {
  it("parses standard 425/500 share and roundtrips notation & nativeShare", () => {
    const sample = `Size It Up
#101

Score: 425/500

🟥🟥🟥🟥⬜ 84
🟥🟥🟥🟥🟥 96
🟥🟥🟥⬜⬜ 65
🟥🟥🟥🟥⬜ 80
🟥🟥🟥🟥🟥 100

https://magnitudle.com/size-it-up`;

    const parsed = sizeitupGame.parse(sample);
    expect(parsed).not.toBeNull();
    expect(parsed?.gameSlug).toBe("sizeitup");
    expect(parsed?.puzzleNumber).toBe(101);
    expect(parsed?.puzzleDate).toBe("2026-11-18");
    expect(parsed?.score).toBe(425);
    expect(parsed?.maxScore).toBe(500);
    expect(parsed?.won).toBe(true);
    expect(parsed?.summaryLabel).toBe("425/500");
    expect(parsed?.grid).toEqual([
      "🟥🟥🟥🟥⬜ 84",
      "🟥🟥🟥🟥🟥 96",
      "🟥🟥🟥⬜⬜ 65",
      "🟥🟥🟥🟥⬜ 80",
      "🟥🟥🟥🟥🟥 100",
    ]);
    expect(parsed?.metadata).toEqual({ score: 425, maxScore: 500 });
    expect(parsed?.notation).toBe("si425/500:84,96,65,80,100");

    const decoded = sizeitupGame.decodeNotation(parsed!.notation);
    expect(decoded).toEqual({
      summaryLabel: "425/500",
      grid: [
        "🟥🟥🟥🟥⬜ 84",
        "🟥🟥🟥🟥🟥 96",
        "🟥🟥🟥⬜⬜ 65",
        "🟥🟥🟥🟥⬜ 80",
        "🟥🟥🟥🟥🟥 100",
      ],
      metadata: { score: 425, maxScore: 500 },
    });

    const native = formatNativeShareText(parsed!);
    const reparsed = sizeitupGame.parse(native);
    expect(reparsed?.notation).toBe(parsed?.notation);
  });

  it("parses starred rounds and 0/500 losses", () => {
    const sample = `Size It Up
#126

Score: 0/500

⬜⬜⬜⬜⬜ 0*
⬜⬜⬜⬜⬜ 0
⬜⬜⬜⬜⬜ 0
⬜⬜⬜⬜⬜ 0
⬜⬜⬜⬜⬜ 0

* Scale source updated
https://magnitudle.com/size-it-up`;

    const parsed = sizeitupGame.parse(sample);
    expect(parsed?.puzzleDate).toBe("2026-12-13");
    expect(parsed?.won).toBe(false);
    expect(parsed?.score).toBe(0);
    expect(parsed?.notation).toBe("si0/500:0,0,0,0,0");
  });

  it("rejects Practice, Admin, variant modes, and malformed notations", () => {
    expect(
      sizeitupGame.parse(
        `Size It Up\n#101\n\nScore: 425/500\n\n🟥🟥🟥🟥⬜ 84\n\nPractice\nhttps://magnitudle.com/size-it-up?practice=1`,
      ),
    ).toBeNull();
    expect(
      sizeitupGame.parse(
        `Size It Up\n#101\n\nScore: 425/500\n\n🟥🟥🟥🟥⬜ 84\n\nAdmin`,
      ),
    ).toBeNull();
    expect(
      sizeitupGame.parse(
        `Size It Up\n#101\n\nScore: 425/500\n\n🟥🟥🟥🟥⬜ 84\n\nhttps://magnitudle.com/size-it-up/pop-culture`,
      ),
    ).toBeNull();
    expect(sizeitupGame.decodeNotation("si600/500:84")).toBeNull();
    expect(sizeitupGame.decodeNotation("si425/500:84,96", 2)).toBeNull();
  });
});
