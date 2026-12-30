import { describe, expect, it } from "vitest";
import { radiordleGame } from "./index.js";

describe("radiordleGame", () => {
  it("parses winning share text", () => {
    const sample = "🩻 Radiordle Day 361 3/5\n🟥🟨🟩⬛⬛\nhttps://radiordle.org";
    const parsed = radiordleGame.parse(sample);
    expect(parsed).not.toBeNull();
    expect(parsed?.puzzleNumber).toBe(361);
    expect(parsed?.puzzleDate).toBe("2026-12-24");
    expect(parsed?.won).toBe(true);
    expect(parsed?.score).toBe(3);
    expect(parsed?.notation).toBe("rad3/5:RYGBB");
    expect(
      radiordleGame.decodeNotation(parsed!.notation, 1)?.summaryLabel,
    ).toBe("3/5");
  });

  it("parses Day 1 and archive loss", () => {
    const loss = radiordleGame.parse(
      "🩻 Radiordle Archive Day 1 X/5\n🟥🟨🟥🟨🟥\nhttps://radiordle.org",
    );
    expect(loss?.puzzleDate).toBe("2025-12-29");
    expect(loss?.won).toBe(false);
    expect(loss?.score).toBe(6);
    expect(loss?.notation).toBe("radX/5:RYRYR");
  });
});
