import { describe, expect, it } from "vitest";
import { dialedtimeGame } from "./index.js";

describe("dialedtime parser", () => {
  it("parses Dialed Time daily share text", () => {
    const sample = [
      "Time Daily — Nov 18",
      "Day 3",
      "39.75/50 🟨🟩🟧🟨🟩",
      "https://dialed.gg/time?d=1&s=39.75",
    ].join("\n");
    const parsed = dialedtimeGame.parse(sample, { fallbackDate: "2026-12-23" });
    expect(parsed?.puzzleDate).toBe("2026-11-18");
    expect(parsed?.score).toBe(39.75);
    expect(parsed?.notation).toBe("dt3975/50:YGOYG");
    const decoded = dialedtimeGame.decodeNotation(parsed!.notation);
    expect(decoded?.grid).toEqual(["🟨🟩🟧🟨🟩"]);
  });
});
