import { describe, expect, it } from "vitest";
import { landmarkdGame } from "./index.js";

describe("landmarkd parser", () => {
  it("parses Landmarkd share text and roundtrips notation", () => {
    const sample = [
      "🏛️ Landmarkd #295",
      "3/5 • ⏱️ 0:42",
      "🟥🟥🟩⬜⬜",
      "",
      "Play at: https://landmarkdgame.com",
    ].join("\n");

    const parsed = landmarkdGame.parse(sample);
    expect(parsed).not.toBeNull();
    expect(parsed?.puzzleNumber).toBe(295);
    expect(parsed?.puzzleDate).toBe("2026-11-18");
    expect(parsed?.score).toBe(3);
    expect(parsed?.won).toBe(true);
    expect(parsed?.notation).toBe("ld3/5:t42:RRGWW");
    expect(landmarkdGame.decodeNotation(parsed!.notation)?.grid).toEqual(["🟥🟥🟩⬜⬜"]);
  });
});
