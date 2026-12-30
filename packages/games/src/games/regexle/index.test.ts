import { describe, expect, it } from "vitest";
import { regexleGame } from "./index.js";

describe("regexle parser", () => {
  it("parses regexle.com share text and roundtrips notation", () => {
    const sample =
      "regexle.com #142 \nTime: 1:42\nHints: 1\n\n   🟩🟩🟩\n🟩🟨🟩🟩\n   🟩🟩🟩";
    const parsed = regexleGame.parse(sample);
    expect(parsed).not.toBeNull();
    expect(parsed?.puzzleNumber).toBe(142);
    expect(parsed?.score).toBe(102);
    expect(parsed?.won).toBe(true);
    expect(parsed?.notation).toBe("rx102h1:GGG/GYGG/GGG");
    expect(regexleGame.decodeNotation(parsed!.notation)?.grid).toEqual([
      "🟩🟩🟩",
      "🟩🟨🟩🟩",
      "🟩🟩🟩",
    ]);
  });
});
