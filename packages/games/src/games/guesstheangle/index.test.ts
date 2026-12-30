import { describe, expect, it } from "vitest";
import { guesstheangleGame } from "./index.js";

describe("guesstheangle parser", () => {
  it("parses winning Guess The Angle share text", () => {
    const sample = "#GuessTheAngle #648\n\n📐 🟥🟨🟩⬜\n\nhttps://GuessTheAngle.wtf";
    const parsed = guesstheangleGame.parse(sample);
    expect(parsed).not.toBeNull();
    expect(parsed?.puzzleNumber).toBe(648);
    expect(parsed?.puzzleDate).toBe("2026-11-18");
    expect(parsed?.score).toBe(3);
    expect(parsed?.won).toBe(true);
    expect(parsed?.notation).toBe("ga3/4:RYGW");
    const decoded = guesstheangleGame.decodeNotation(parsed!.notation);
    expect(decoded?.grid).toEqual(["📐 🟥🟨🟩⬜"]);
  });

  it("parses losing Guess The Angle share text", () => {
    const sample = "#GuessTheAngle #648\n\n📐 🟥🟥🟨🟥\n\nhttps://GuessTheAngle.wtf";
    const parsed = guesstheangleGame.parse(sample);
    expect(parsed?.won).toBe(false);
    expect(parsed?.score).toBe(5);
    expect(parsed?.summaryLabel).toBe("X/4");
    expect(parsed?.notation).toBe("gaX/4:RRYR");
  });
});
