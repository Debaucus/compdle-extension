import { describe, expect, it } from "vitest";
import { flickleGame } from "./index.js";

describe("flickleGame", () => {
  it("parses winning Flickle share text", () => {
    const sample = "#Flickle #1716\n\n🎬🟥⬛🟩⬜⬜⬜\n\nhttps://flickle.app/";
    const parsed = flickleGame.parse(sample);
    expect(parsed).not.toBeNull();
    expect(parsed?.puzzleNumber).toBe(1716);
    expect(parsed?.puzzleDate).toBe("2026-12-23");
    expect(parsed?.won).toBe(true);
    expect(parsed?.score).toBe(3);
    expect(parsed?.notation).toBe("fl3/6:RBGWWW");
    expect(flickleGame.decodeNotation(parsed!.notation, 1)?.summaryLabel).toBe(
      "3/6",
    );
  });

  it("parses loss share text and puzzle #1", () => {
    const loss = flickleGame.parse(
      "#Flickle #1\n\n🎬🟥⬛🟥🟥⬛🟥❌\n\nhttps://flickle.app/",
    );
    expect(loss?.puzzleDate).toBe("2022-04-13");
    expect(loss?.won).toBe(false);
    expect(loss?.score).toBe(7);
    expect(loss?.notation).toBe("flX/6:RBRRBR");
  });
});
