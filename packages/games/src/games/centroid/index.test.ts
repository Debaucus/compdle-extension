import { describe, expect, it } from "vitest";
import { centroidGame } from "./index.js";

describe("centroid parser", () => {
  it("parses Centroid daily share text and roundtrips notation", () => {
    const sample = [
      "Centroid 2026-11-18",
      "Score: 24/30",
      "EASY: 8/10 (15.2px) | MEDIUM: 9/10 (10.1px) | HARD: 7/10 (25.0px)",
      "Total Distance: 50.3px",
      "Streak: 3 🔥",
      "Percentile: 82%",
    ].join("\n");

    const parsed = centroidGame.parse(sample);
    expect(parsed).not.toBeNull();
    expect(parsed?.puzzleDate).toBe("2026-11-18");
    expect(parsed?.score).toBe(24);
    expect(parsed?.maxScore).toBe(30);
    expect(parsed?.won).toBe(true);
    expect(parsed?.notation).toBe("ct24/30:8-152,9-101,7-250");

    const decoded = centroidGame.decodeNotation(parsed!.notation);
    expect(decoded?.summaryLabel).toBe("24/30");
    expect(decoded?.grid).toEqual(parsed?.grid);
  });
});
