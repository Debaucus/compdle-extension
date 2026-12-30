import { describe, expect, it } from "vitest";
import { formatNativeShareText } from "../../nativeShare.js";
import { dailydozenGame } from "./index.js";

describe("dailydozenGame parser", () => {
  it("parses a live Daily Dozen share with Double Dip (🟪) and time", () => {
    const sample = `The Dozen: Daily Trivia
Game 1214

Score: 785
🟩🟩🟪
🟩🟥🟩
🟩🟩🟩
8 Correct, Time 1:23

dailydozentrivia.com

@TheDozenTrivia x @BarstoolSports`;

    const parsed = dailydozenGame.parse(sample);
    expect(parsed).not.toBeNull();
    expect(parsed?.gameSlug).toBe("dailydozen");
    expect(parsed?.puzzleNumber).toBe(1214);
    expect(parsed?.puzzleDate).toBe("2026-11-18");
    expect(parsed?.score).toBe(785);
    expect(parsed?.maxScore).toBe(1000);
    expect(parsed?.won).toBe(true);
    expect(parsed?.summaryLabel).toBe("785 pts (8/9)");
    expect(parsed?.grid).toEqual(["🟩🟩🟪", "🟩🟥🟩", "🟩🟩🟩"]);
    expect(parsed?.metadata).toEqual({
      points: 785,
      correct: 8,
      doubleDips: 1,
      timeSeconds: 83,
    });
    expect(parsed?.notation).toBe("s785:c8:GGP/GRG/GGG@t83");

    const decoded = dailydozenGame.decodeNotation(parsed!.notation);
    expect(decoded).toEqual({
      summaryLabel: "785 pts (8/9)",
      grid: ["🟩🟩🟪", "🟩🟥🟩", "🟩🟩🟩"],
      metadata: {
        points: 785,
        correct: 8,
        doubleDips: 1,
        timeSeconds: 83,
      },
    });

    const native = formatNativeShareText(parsed!);
    const reparsed = dailydozenGame.parse(native);
    expect(reparsed?.notation).toBe(parsed?.notation);
  });

  it("parses a Perfect 9/9 share with padded Game 001", () => {
    const sample = `The Dozen: Daily Trivia
Game 001

Score: 995
🟩🟩🟩
🟩🟩🟩
🟩🟩🟩
Perfect, Time 0:42

dailydozentrivia.com`;

    const parsed = dailydozenGame.parse(sample);
    expect(parsed).not.toBeNull();
    expect(parsed?.puzzleNumber).toBe(1);
    expect(parsed?.puzzleDate).toBe("2023-07-24");
    expect(parsed?.score).toBe(995);
    expect(parsed?.summaryLabel).toBe("995 pts (9/9)");
    expect(parsed?.notation).toBe("s995:c9:GGG/GGG/GGG@t42");
  });

  it("falls back to correct * 100 when Score is N/A and handles 0/9 losses", () => {
    const naSample = `The Dozen: Daily Trivia
Game 100

Score: N/A
🟩🟥🟩
🟥🟪🟥
🟥🟥🟩
4 Correct

dailydozentrivia.com`;

    const parsedNa = dailydozenGame.parse(naSample);
    expect(parsedNa).not.toBeNull();
    expect(parsedNa?.puzzleDate).toBe("2023-10-31");
    expect(parsedNa?.score).toBe(400);
    expect(parsedNa?.won).toBe(true);
    expect(parsedNa?.summaryLabel).toBe("400 pts (4/9)");
    expect(parsedNa?.notation).toBe("s400:c4:GRG/RPR/RRG");

    const lossSample = `The Dozen: Daily Trivia
Game 425

Score: N/A
🟥🟥🟥
🟥⬜🟥
🟥🟥🟥
0 Correct

dailydozentrivia.com`;

    const parsedLoss = dailydozenGame.parse(lossSample);
    expect(parsedLoss).not.toBeNull();
    expect(parsedLoss?.score).toBe(0);
    expect(parsedLoss?.won).toBe(false);
    expect(parsedLoss?.summaryLabel).toBe("0 pts (0/9)");
  });

  it("rejects unrelated text and malformed notations", () => {
    expect(
      dailydozenGame.parse("Wordle 1,245 3/6\n\n🟩🟩🟩🟩🟩"),
    ).toBeNull();
    expect(
      dailydozenGame.parse("The Dozen: Daily Trivia\nGame 425\n🟩🟩🟩"),
    ).toBeNull();
    expect(dailydozenGame.decodeNotation("s785:c9:GGP/GRG/GGG")).toBeNull();
    expect(dailydozenGame.decodeNotation("s785:c8:GGP/GRG/GGG", 2)).toBeNull();
  });
});
