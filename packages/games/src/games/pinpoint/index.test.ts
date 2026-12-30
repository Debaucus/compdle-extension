import { describe, expect, it } from "vitest";
import { pinpointGame } from "./index.js";

describe("pinpointGame parser", () => {
  it("parses a standard winning LinkedIn Pinpoint share for current puzzle date", () => {
    const sample = `Pinpoint #932 | 2/5 📌
🟦🟦⬜⬜⬜
https://lnkd.in/pinpoint`;

    const parsed = pinpointGame.parse(sample);
    expect(parsed).not.toBeNull();
    expect(parsed?.gameSlug).toBe("pinpoint");
    expect(parsed?.puzzleNumber).toBe(932);
    expect(parsed?.puzzleDate).toBe("2026-11-18");
    expect(parsed?.score).toBe(2);
    expect(parsed?.maxScore).toBe(5);
    expect(parsed?.won).toBe(true);
    expect(parsed?.summaryLabel).toBe("2/5");
    expect(parsed?.metadata).toEqual({ attempts: 2 });
    expect(parsed?.notation).toBe("2:BBWWW");
    expect(parsed?.grid).toEqual(["🟦🟦⬜⬜⬜"]);

    const decoded = pinpointGame.decodeNotation(parsed!.notation);
    expect(decoded).toEqual({
      summaryLabel: "2/5",
      grid: ["🟦🟦⬜⬜⬜"],
      metadata: { attempts: 2 },
    });
  });

  it("parses a conversational Pinpoint share without an explicit emoji row", () => {
    const sample = "I solved Pinpoint #932 in 3 guesses! 📌";

    const parsed = pinpointGame.parse(sample);
    expect(parsed).not.toBeNull();
    expect(parsed?.puzzleNumber).toBe(932);
    expect(parsed?.puzzleDate).toBe("2026-11-18");
    expect(parsed?.score).toBe(3);
    expect(parsed?.won).toBe(true);
    expect(parsed?.summaryLabel).toBe("3/5");
    expect(parsed?.grid).toEqual(["🟦🟦🟦⬜⬜"]);
    expect(parsed?.notation).toBe("3:BBBWW");
  });

  it("parses a losing Pinpoint share", () => {
    const sample = `Pinpoint #932 | X/5 📌
🟥🟥🟥🟥🟥`;

    const parsed = pinpointGame.parse(sample);
    expect(parsed).not.toBeNull();
    expect(parsed?.won).toBe(false);
    expect(parsed?.score).toBe(6);
    expect(parsed?.summaryLabel).toBe("X/5");
    expect(parsed?.metadata).toEqual({ attempts: 5 });
    expect(parsed?.notation).toBe("X:RRRRR");
  });

  it("returns null for unrelated text or malformed notations", () => {
    expect(pinpointGame.parse("Wordle 1,245 3/6\n\n🟩🟩🟩🟩🟩")).toBeNull();
    expect(pinpointGame.parse("Pinpoint #932")).toBeNull();
    expect(pinpointGame.decodeNotation("2:BBWW")).toBeNull();
    expect(pinpointGame.decodeNotation("2:BBWWW", 2)).toBeNull();
  });
});
