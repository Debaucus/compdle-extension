import { describe, expect, it } from "vitest";
import { estimaniaGame } from "./index.js";

describe("estimania parser", () => {
  it("parses Estimania daily share text and roundtrips notation", () => {
    const sample = [
      "Estimania 2026-11-18 — Daily Theme",
      "",
      "Q1: ████████░░ 80",
      "Q2: ███████░░░ 70",
      "Q3: █████████░ 90",
      "Q4: █████░░░░░ 50",
      "Q5: ██████████ 100",
      "",
      "Total: 390/500 🎯 — Better than 78% of players",
      "",
      "Think you can beat 390? https://estimania.app",
    ].join("\n");

    const parsed = estimaniaGame.parse(sample);
    expect(parsed).not.toBeNull();
    expect(parsed?.puzzleDate).toBe("2026-11-18");
    expect(parsed?.puzzleTitle).toBe("Daily Theme");
    expect(parsed?.score).toBe(390);
    expect(parsed?.maxScore).toBe(500);
    expect(parsed?.notation).toBe("em390/500:80,70,90,50,100");
    const decoded = estimaniaGame.decodeNotation(parsed!.notation);
    expect(decoded?.summaryLabel).toBe("390/500");
    expect(decoded?.grid).toEqual(parsed?.grid);
  });
});
