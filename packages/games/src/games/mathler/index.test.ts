import { describe, expect, it } from "vitest";
import { mathlerGame } from "./index.js";

describe("mathler parser", () => {
  it("parses Mathler share text and roundtrips notation", () => {
    const sample =
      "Mathler #1750 — 3/6\n\n⬜🟨⬜🟨⬜⬜\n🟨🟩🟩⬜🟨🟩\n🟩🟩🟩🟩🟩🟩\n\nCan you beat me? mathler.com";
    const parsed = mathlerGame.parse(sample);
    expect(parsed).not.toBeNull();
    expect(parsed?.puzzleNumber).toBe(1750);
    expect(parsed?.puzzleDate).toBe("2026-11-18");
    expect(parsed?.score).toBe(3);
    expect(parsed?.won).toBe(true);
    expect(parsed?.notation).toBe("ml3:WYWYWW/YGGWYG/GGGGGG");
    expect(mathlerGame.decodeNotation(parsed!.notation)?.grid).toEqual([
      "⬜🟨⬜🟨⬜⬜",
      "🟨🟩🟩⬜🟨🟩",
      "🟩🟩🟩🟩🟩🟩",
    ]);
  });

  it("parses Mathler loss share text", () => {
    const sample =
      "Mathler #1750 — So close!\n\n⬜⬜⬜⬜⬜⬜\n⬜🟨⬜⬜⬜⬜\n⬜🟨⬜🟨⬜⬜\n⬜🟩⬜🟨⬜⬜\n🟩🟩⬜🟨⬜⬜\n🟩🟩🟩🟩🟨⬜\n\nCan you beat me? mathler.com";
    const parsed = mathlerGame.parse(sample);
    expect(parsed).not.toBeNull();
    expect(parsed?.won).toBe(false);
    expect(parsed?.score).toBe(7);
    expect(parsed?.summaryLabel).toBe("X/6");
  });
});
