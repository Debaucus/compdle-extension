import { describe, expect, it } from "vitest";
import { dialedsoundGame } from "./index.js";

describe("dialedsound parser", () => {
  it("parses Dialed Sound daily share text", () => {
    const sample = [
      "Sound Daily — Nov 18",
      "Day 5",
      "44.10/50 🟩🟩🟨🟩🟧",
      "https://dialed.gg/sound?d=1&s=44.10",
    ].join("\n");
    const parsed = dialedsoundGame.parse(sample, { fallbackDate: "2026-12-23" });
    expect(parsed?.puzzleDate).toBe("2026-11-18");
    expect(parsed?.score).toBe(44.1);
    expect(parsed?.notation).toBe("ds4410/50:GGYGO");
    const decoded = dialedsoundGame.decodeNotation(parsed!.notation);
    expect(decoded?.grid).toEqual(["🟩🟩🟨🟩🟧"]);
  });
});
