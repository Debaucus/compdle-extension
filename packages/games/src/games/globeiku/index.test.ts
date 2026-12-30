import { describe, expect, it } from "vitest";
import { globeikuGame } from "./index.js";

describe("globeiku parser", () => {
  it("parses winning Globeiku share text and roundtrips notation", () => {
    const sample = "Globeiku #1052 3/7 🟥🟥🟩⬜⬜⬜⬜ https://www.globeiku.com";
    const parsed = globeikuGame.parse(sample);
    expect(parsed).not.toBeNull();
    expect(parsed?.puzzleNumber).toBe(1052);
    expect(parsed?.puzzleDate).toBe("2026-11-18");
    expect(parsed?.score).toBe(3);
    expect(parsed?.won).toBe(true);
    expect(parsed?.notation).toBe("gk3/7:RRGWWWW");
    expect(globeikuGame.decodeNotation(parsed!.notation)?.grid).toEqual(["🟥🟥🟩⬜⬜⬜⬜"]);
  });

  it("parses losing Globeiku share text", () => {
    const parsed = globeikuGame.parse("Globeiku #1052 X/7 🟥🟥🟥🟥🟥🟥🟥 https://www.globeiku.com");
    expect(parsed?.won).toBe(false);
    expect(parsed?.score).toBe(8);
    expect(parsed?.summaryLabel).toBe("X/7");
    expect(parsed?.notation).toBe("gkX/7:RRRRRRR");
  });
});
