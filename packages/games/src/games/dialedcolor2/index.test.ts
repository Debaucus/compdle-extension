import { describe, expect, it } from "vitest";
import { dialedcolor2Game } from "./index.js";

describe("dialedcolor2 parser", () => {
  it("parses standard Dialed Color2 daily share text", () => {
    const sample = [
      "Color2 Daily — Nov 18",
      "Day 4",
      "41.80/50 🟩🟨🟩🟧🟥",
      "https://dialed.gg/color2?d=1&s=41.80",
    ].join("\n");

    const parsed = dialedcolor2Game.parse(sample, { fallbackDate: "2026-12-23" });
    expect(parsed).not.toBeNull();
    expect(parsed?.puzzleDate).toBe("2026-11-18");
    expect(parsed?.score).toBe(41.8);
    expect(parsed?.maxScore).toBe(50);
    expect(parsed?.won).toBe(true);
    expect(parsed?.summaryLabel).toBe("41.80/50");
    expect(parsed?.grid).toEqual(["🟩🟨🟩🟧🟥"]);
    expect(parsed?.notation).toBe("d24180/50:GYGOR");

    const decoded = dialedcolor2Game.decodeNotation(parsed!.notation);
    expect(decoded?.summaryLabel).toBe("41.80/50");
    expect(decoded?.grid).toEqual(["🟩🟨🟩🟧🟥"]);
  });

  it("rejects Dialed Color Daily share text", () => {
    const sample = [
      "Color Daily — Nov 18",
      "42.30/50 🟩🟨🟩🟧🟩",
      "https://dialed.gg/color?d=1&s=42.30",
    ].join("\n");
    expect(dialedcolor2Game.parse(sample)).toBeNull();
  });
});
