import { describe, expect, it } from "vitest";
import { fermiGame } from "./index.js";

describe("fermiGame parser", () => {
  it("parses a daily Fermi share with arrows, summary score, percentile, and URL", () => {
    const sample = `Fermi · No. 115
01 ↓ 3.00×
02 ↓ 2.80×
03 ↓ 32.5×
─────────
6.49× score · top 60%
https://fermi.gg/s/daily`;

    const parsed = fermiGame.parse(sample);
    expect(parsed).not.toBeNull();
    expect(parsed?.gameSlug).toBe("fermi");
    expect(parsed?.puzzleNumber).toBe(115);
    expect(parsed?.puzzleDate).toBe("2026-11-18");
    expect(parsed?.score).toBe(6.49);
    expect(parsed?.won).toBe(true);
    expect(parsed?.summaryLabel).toBe("6.49×");
    expect(parsed?.grid).toEqual([
      "01 ↓ 3.00×",
      "02 ↓ 2.80×",
      "03 ↓ 32.5×",
      "top 60%",
    ]);
    expect(parsed?.metadata).toEqual({
      multipliers: [3, 2.8, 32.5],
      percentile: "top 60%",
    });
  });

  it("parses Fermi with upward arrows and ascii x", () => {
    const sample = `Fermi #42
01 ↑ 1.25x
02 ↓ 2.00x
03 ↑ 1.60x
1.59x score`;

    const parsed = fermiGame.parse(sample);
    expect(parsed).not.toBeNull();
    expect(parsed?.puzzleNumber).toBe(42);
    expect(parsed?.score).toBe(1.59);
    expect(parsed?.summaryLabel).toBe("1.59×");
    expect(parsed?.grid).toEqual([
      "01 ↑ 1.25x",
      "02 ↓ 2.00x",
      "03 ↑ 1.60x",
    ]);
  });

  it("parses parenthesized Fermi percentile and roundtrips through notation", () => {
    const sample = `Fermi · No. 115
01 ↓ 3.00×
02 ↓ 2.80×
03 ↓ 32.5×
6.49× score (top 25%)`;

    const parsed = fermiGame.parse(sample);
    expect(parsed).not.toBeNull();
    expect(parsed?.notation).toBe("6.49:01d3.00/02d2.80/03d32.5@25");
    expect(parsed?.metadata).toEqual({
      multipliers: [3, 2.8, 32.5],
      percentile: "top 25%",
    });
    const decoded = fermiGame.decodeNotation(parsed!.notation, parsed!.notationVersion);
    expect(decoded?.metadata).toEqual({
      multipliers: [3, 2.8, 32.5],
      percentile: "top 25%",
    });
  });
});
