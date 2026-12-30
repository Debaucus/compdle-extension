import { describe, expect, it } from "vitest";
import { formatNativeShareText } from "../../nativeShare.js";
import { moviegridGame } from "./index.js";

describe("moviegridGame parser", () => {
  it("parses a live Movie Grid share and roundtrips notation & nativeShare", () => {
    const sample = `Movie Grid - 11/18/2026:

7/9 Correct

Score: 642

🟩🟩🟩
🟩⬜🟩
🟩⬜🟩
https://www.moviegrid.io`;

    const parsed = moviegridGame.parse(sample);
    expect(parsed).not.toBeNull();
    expect(parsed?.gameSlug).toBe("moviegrid");
    expect(parsed?.puzzleDate).toBe("2026-11-18");
    expect(parsed?.puzzleNumber).toBe(1227);
    expect(parsed?.score).toBe(642);
    expect(parsed?.maxScore).toBe(900);
    expect(parsed?.won).toBe(true);
    expect(parsed?.summaryLabel).toBe("642 (7/9)");
    expect(parsed?.grid).toEqual(["🟩🟩🟩", "🟩⬜🟩", "🟩⬜🟩"]);
    expect(parsed?.metadata).toEqual({ points: 642, correct: 7 });
    expect(parsed?.notation).toBe("s642:c7:GGG/GWG/GWG");

    const decoded = moviegridGame.decodeNotation(parsed!.notation);
    expect(decoded).toEqual({
      summaryLabel: "642 (7/9)",
      grid: ["🟩🟩🟩", "🟩⬜🟩", "🟩⬜🟩"],
      metadata: { points: 642, correct: 7 },
    });

    const native = formatNativeShareText(parsed!);
    const reparsed = moviegridGame.parse(native);
    expect(reparsed?.notation).toBe(parsed?.notation);
  });

  it("parses legacy MovieGrid Game! shares and fractional scores", () => {
    const sample = `MovieGrid Game!
For 11/18/2026: 8/9 Correct
Score: 745.5
🟩🟩🟩
🟩⬛🟩
🟩🟩🟩
https://www.moviegrid.io/`;

    const parsed = moviegridGame.parse(sample);
    expect(parsed).not.toBeNull();
    expect(parsed?.score).toBe(745.5);
    expect(parsed?.summaryLabel).toBe("745.5 (8/9)");
    expect(parsed?.grid).toEqual(["🟩🟩🟩", "🟩⬜🟩", "🟩🟩🟩"]);
    expect(parsed?.notation).toBe("s745.5:c8:GGG/GWG/GGG");
  });

  it("handles 0/9 loss and rejects undated special grids or malformed text", () => {
    const loss = `Movie Grid - 11/18/2026:

0/9 Correct

Score: 0

⬜⬜⬜
⬜⬜⬜
⬜⬜⬜
https://www.moviegrid.io`;
    const parsedLoss = moviegridGame.parse(loss);
    expect(parsedLoss?.won).toBe(false);
    expect(parsedLoss?.score).toBe(0);

    expect(
      moviegridGame.parse(
        "Will Menaker's Movie Grid - Sponsored by Movie Mindset Season 2:\n\n9/9 Correct\n\nScore: 810\n\n🟩🟩🟩\n🟩🟩🟩\n🟩🟩🟩",
      ),
    ).toBeNull();
    expect(moviegridGame.parse("Wordle 1,245 3/6\n\n🟩🟩🟩🟩🟩")).toBeNull();
    expect(moviegridGame.decodeNotation("s642:c9:GGG/GWG/GWG")).toBeNull();
  });
});
