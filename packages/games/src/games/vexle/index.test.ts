import { describe, expect, it } from "vitest";
import { vexleGame } from "./index.js";

describe("vexle parser", () => {
  it("parses Vexle share text and roundtrips notation", () => {
    const sample = "Vexle #12 · France 3/6\n⬛🟨🟩⬛\n🟩🟩🟨⬛\n🟩🟩🟩🟩\n\nvexle.org";
    const parsed = vexleGame.parse(sample);
    expect(parsed).not.toBeNull();
    expect(parsed?.puzzleNumber).toBe(12);
    expect(parsed?.puzzleTitle).toBe("France");
    expect(parsed?.score).toBe(3);
    expect(parsed?.won).toBe(true);
    expect(parsed?.notation).toBe("vx3:KYGK/GGYK/GGGG");
    expect(vexleGame.decodeNotation(parsed!.notation)?.grid).toEqual([
      "⬛🟨🟩⬛",
      "🟩🟩🟨⬛",
      "🟩🟩🟩🟩",
    ]);
  });
});
