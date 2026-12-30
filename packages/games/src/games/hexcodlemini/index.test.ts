import { describe, expect, it } from "vitest";
import { hexcodleminiGame } from "./index.js";

describe("hexcodlemini parser", () => {
  it("parses winning Hexcodle Mini share text", () => {
    const sample = [
      "I got Hexcodle Mini #967 in 3! Score: 92%",
      "",
      "⬇️⬆️✓",
      "",
      "https://hexcodle.com/mini",
    ].join("\n");

    const parsed = hexcodleminiGame.parse(sample);
    expect(parsed).not.toBeNull();
    expect(parsed?.puzzleNumber).toBe(967);
    expect(parsed?.puzzleDate).toBe("2026-11-18");
    expect(parsed?.score).toBe(92);
    expect(parsed?.won).toBe(true);
    expect(parsed?.notation).toBe("hm92w:3");

    const decoded = hexcodleminiGame.decodeNotation(parsed!.notation);
    expect(decoded?.summaryLabel).toBe("92% (3)");
    expect(decoded?.grid).toEqual(parsed?.grid);
  });

  it("parses losing Hexcodle Mini share text and rejects standard Hexcodle", () => {
    const loss = "I didn't get Hexcodle Mini #967 :( Score: 74%\n\nhttps://hexcodle.com/mini";
    const parsedLoss = hexcodleminiGame.parse(loss);
    expect(parsedLoss?.won).toBe(false);
    expect(parsedLoss?.score).toBe(74);
    expect(parsedLoss?.notation).toBe("hm74x");

    expect(
      hexcodleminiGame.parse("I got Hexcodle #1197 in 4! Score: 89%\n\nhttps://hexcodle.com"),
    ).toBeNull();
  });
});
