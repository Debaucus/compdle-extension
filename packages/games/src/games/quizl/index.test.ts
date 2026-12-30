import { describe, expect, it } from "vitest";
import { quizlGame } from "./index.js";

describe("quizlGame", () => {
  it("parses Quizl share text with optional streak", () => {
    const sample = "Play: https://quizl.io\n\nQuizl#1745 🟩🟥🟩🟩🟩 | 🔥 x4";
    const parsed = quizlGame.parse(sample);
    expect(parsed).not.toBeNull();
    expect(parsed?.puzzleNumber).toBe(1745);
    expect(parsed?.puzzleDate).toBe("2026-12-24");
    expect(parsed?.score).toBe(4);
    expect(parsed?.won).toBe(true);
    expect(parsed?.metadata.streak).toBe(4);
    expect(parsed?.notation).toBe("qzl4:GRGGG");
    const decoded = quizlGame.decodeNotation(parsed!.notation, 1);
    expect(decoded?.summaryLabel).toBe("4/5");
    expect(decoded?.grid).toEqual(["🟩🟥🟩🟩🟩"]);
  });

  it("handles perfect 5/5 with brain emoji and puzzle #1 epoch date", () => {
    const perfect = quizlGame.parse("Play: https://quizl.io\n\nQuizl#1 🟩🟩🟩🟩🟩 🧠");
    expect(perfect?.puzzleDate).toBe("2022-03-16");
    expect(perfect?.score).toBe(5);
    expect(perfect?.notation).toBe("qzl5:GGGGG");
  });
});
