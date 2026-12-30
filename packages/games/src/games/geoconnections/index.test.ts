import { describe, expect, it } from "vitest";
import { geoconnectionsGame } from "./index.js";

describe("geoconnections parser", () => {
  it("parses GeoConnections share text and roundtrips notation", () => {
    const sample = [
      "GeoConnections #662",
      "🟨🟨🟨🟨",
      "🟩🟩🟦🟩",
      "🟩🟩🟩🟩",
      "🟦🟦🟦🟦",
      "🟪🟪🟪🟪",
      "https://geoconnections.net/s/662",
    ].join("\n");

    const parsed = geoconnectionsGame.parse(sample);
    expect(parsed).not.toBeNull();
    expect(parsed?.puzzleNumber).toBe(662);
    expect(parsed?.puzzleDate).toBe("2026-11-18");
    expect(parsed?.score).toBe(1);
    expect(parsed?.won).toBe(true);
    expect(parsed?.summaryLabel).toBe("1 mistake");
    expect(parsed?.notation).toBe("gn1:YYYY/GGBG/GGGG/BBBB/PPPP");
    expect(geoconnectionsGame.decodeNotation(parsed!.notation)?.grid).toEqual(parsed?.grid);
  });
});
