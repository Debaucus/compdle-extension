import { describe, expect, it } from "vitest";
import { bandleGame } from "./index.js";

describe("bandleGame parser", () => {
  it("parses a live speakerless winning Bandle share", () => {
    const sample = `Bandle #1553 3/6
🟥🟥🟩⬜⬜⬜
Found: 145/150 (96.7%)
Current Streak: 12 (max 24)
#Bandle #Bandle1553
https://bandle.app`;

    const parsed = bandleGame.parse(sample);
    expect(parsed).not.toBeNull();
    expect(parsed?.gameSlug).toBe("bandle");
    expect(parsed?.puzzleNumber).toBe(1553);
    expect(parsed?.puzzleDate).toBe("2026-11-18");
    expect(parsed?.score).toBe(3);
    expect(parsed?.maxScore).toBe(6);
    expect(parsed?.won).toBe(true);
    expect(parsed?.summaryLabel).toBe("3/6");
    expect(parsed?.metadata).toEqual({ attempts: 3 });
    expect(parsed?.notation).toBe("3:RRGWWW");
    expect(parsed?.grid).toEqual(["🟥🟥🟩⬜⬜⬜"]);

    const decoded = bandleGame.decodeNotation(parsed!.notation);
    expect(decoded).toEqual({
      summaryLabel: "3/6",
      grid: ["🟥🟥🟩⬜⬜⬜"],
      metadata: { attempts: 3 },
    });
  });

  it("parses a live losing Bandle share with lowercase x/6", () => {
    const sample = `Bandle #1553 x/6
🟥🟨🟥🟥⬛🟥
Found: 145/150 (96.0%)`;

    const parsed = bandleGame.parse(sample);
    expect(parsed).not.toBeNull();
    expect(parsed?.puzzleNumber).toBe(1553);
    expect(parsed?.won).toBe(false);
    expect(parsed?.score).toBe(7);
    expect(parsed?.maxScore).toBe(6);
    expect(parsed?.summaryLabel).toBe("X/6");
    expect(parsed?.metadata).toEqual({ attempts: 6 });
    expect(parsed?.notation).toBe("X:RYRRBR");
    expect(parsed?.grid).toEqual(["🟥🟨🟥🟥⬛🟥"]);
  });

  it("still parses legacy shares with leading speaker emojis", () => {
    const sample1 = `Bandle #1553 3/6
🔉🟥🟥🟩⬜⬜⬜`;
    const sample2 = `Bandle #1553 x/6
🔊🟥🟨🟥🟥🟧🟥`;

    const parsed1 = bandleGame.parse(sample1);
    expect(parsed1?.won).toBe(true);
    expect(parsed1?.score).toBe(3);
    expect(parsed1?.notation).toBe("3:RRGWWW");
    expect(parsed1?.grid).toEqual(["🟥🟥🟩⬜⬜⬜"]);

    const parsed2 = bandleGame.parse(sample2);
    expect(parsed2?.won).toBe(false);
    expect(parsed2?.score).toBe(7);
    expect(parsed2?.notation).toBe("X:RYRROR");
    expect(parsed2?.grid).toEqual(["🟥🟨🟥🟥🟧🟥"]);
  });

  it("parses and roundtrips 7-instrument Bandle shares", () => {
    const winSample = `Bandle #1554 4/7
🟥🟥🟨🟩⬜⬜⬜
Found: 146/151 (96.7%)`;
    const parsedWin = bandleGame.parse(winSample);
    expect(parsedWin).not.toBeNull();
    expect(parsedWin?.score).toBe(4);
    expect(parsedWin?.maxScore).toBe(7);
    expect(parsedWin?.won).toBe(true);
    expect(parsedWin?.summaryLabel).toBe("4/7");
    expect(parsedWin?.notation).toBe("4/7:RRYGWWW");
    expect(parsedWin?.grid).toEqual(["🟥🟥🟨🟩⬜⬜⬜"]);
    expect(bandleGame.decodeNotation("4/7:RRYGWWW")).toEqual({
      summaryLabel: "4/7",
      grid: ["🟥🟥🟨🟩⬜⬜⬜"],
      metadata: { attempts: 4 },
    });

    const lossSample = `Bandle #1554 x/7
🟥🟨🟥🟨🟥🟥⬛`;
    const parsedLoss = bandleGame.parse(lossSample);
    expect(parsedLoss?.won).toBe(false);
    expect(parsedLoss?.score).toBe(8);
    expect(parsedLoss?.maxScore).toBe(7);
    expect(parsedLoss?.summaryLabel).toBe("X/7");
    expect(parsedLoss?.notation).toBe("X/7:RYRYRRB");
  });

  it("decodes legacy stored 6-layer notations cleanly", () => {
    expect(bandleGame.decodeNotation("3:RRGWWW")).toEqual({
      summaryLabel: "3/6",
      grid: ["🟥🟥🟩⬜⬜⬜"],
      metadata: { attempts: 3 },
    });
    expect(bandleGame.decodeNotation("X:RYRROR")).toEqual({
      summaryLabel: "X/6",
      grid: ["🟥🟨🟥🟥🟧🟥"],
      metadata: { attempts: 6 },
    });
  });

  it("returns null for unrelated text, mismatched lengths, or malformed notations", () => {
    expect(bandleGame.parse("Wordle 1,245 3/6\n\n🟩🟩🟩🟩🟩")).toBeNull();
    expect(bandleGame.parse("Bandle #1553 3/6\n🔉🟥🟥")).toBeNull();
    expect(bandleGame.parse("Bandle #1553 3/6\n🟥🟥🟥🟩⬜⬜⬜")).toBeNull();
    expect(bandleGame.parse("Bandle #1554 7/6\n🟥🟥🟥🟩⬜⬜")).toBeNull();
    expect(bandleGame.decodeNotation("3:RRGWW")).toBeNull();
    expect(bandleGame.decodeNotation("7:RRGWWW")).toBeNull();
    expect(bandleGame.decodeNotation("3/7:RRGWWW")).toBeNull();
    expect(bandleGame.decodeNotation("3:RRGWWW", 2)).toBeNull();
  });
});
