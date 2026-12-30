import { describe, expect, it } from "vitest";
import { chronoGame } from "./index.js";

describe("chrono parser", () => {
  it("parses winning Chrono share text and roundtrips notation", () => {
    const sample =
      "🥈 CHRONO  #1420\n\n🟢🟢⚪️⚪️🟢🟢\n🟢🟢🟢🟢🟢🟢\n\n⏱: 42.3\n🔥: 5\nhttps://chrono.quest";
    const parsed = chronoGame.parse(sample);
    expect(parsed).not.toBeNull();
    expect(parsed?.puzzleNumber).toBe(1420);
    expect(parsed?.score).toBe(2);
    expect(parsed?.won).toBe(true);
    expect(parsed?.notation).toBe("ch2t423:GGWWGG/GGGGGG");
    expect(chronoGame.decodeNotation(parsed!.notation)?.grid).toEqual([
      "🟢🟢⚪️⚪️🟢🟢",
      "🟢🟢🟢🟢🟢🟢",
    ]);
  });

  it("parses lost Chrono share text", () => {
    const sample =
      "😬 CHRONO #1420\n\n🟢⚪️⚪️⚪️⚪️🟢\n🟢🟢⚪️⚪️⚪️🟢\n🟢🟢⚪️⚪️🟢🟢\n\n⏱: 65.0\n🔥: 0\nhttps://chrono.quest";
    const parsed = chronoGame.parse(sample);
    expect(parsed).not.toBeNull();
    expect(parsed?.won).toBe(false);
    expect(parsed?.score).toBe(4);
    expect(parsed?.summaryLabel).toBe("X/3");
  });
});
