import { describe, expect, it } from "vitest";
import { formatNativeShareText } from "../../nativeShare.js";
import { cramdleGame } from "./index.js";

const TIMED_ONLY = [
  "Cramdle #81 📦",
  "\u23F1\uFE0F 54.64 m²",
  "https://cramdle.com",
].join("\n");

const TIMED_AND_ENDLESS = [
  "Cramdle #81 📦",
  "\u23F1\uFE0F 54.64 m²",
  "🔮 42.10 m²",
  "https://cramdle.com",
].join("\n");

describe("cramdleGame", () => {
  it("parses a Timed-only share with VS16 stopwatch emoji", () => {
    const parsed = cramdleGame.parse(TIMED_ONLY);
    expect(parsed).not.toBeNull();
    expect(parsed?.gameSlug).toBe("cramdle");
    expect(parsed?.puzzleNumber).toBe(81);
    expect(parsed?.puzzleDate).toBe("2026-12-30");
    expect(parsed?.score).toBe(54.64);
    expect(parsed?.maxScore).toBe(100);
    expect(parsed?.won).toBe(true);
    expect(parsed?.summaryLabel).toBe("54.64 m²");
    expect(parsed?.notation).toBe("crd54.64");
    expect(cramdleGame.decodeNotation(parsed!.notation)).toEqual({
      summaryLabel: "54.64 m²",
      grid: ["\u23F1\uFE0F 54.64 m²"],
      metadata: { timedArea: 54.64 },
    });
  });

  it("parses a Timed + Endless share and preserves trailing zeros", () => {
    const parsed = cramdleGame.parse(TIMED_AND_ENDLESS);
    expect(parsed).not.toBeNull();
    expect(parsed?.score).toBe(54.64);
    expect(parsed?.notation).toBe("crd54.64/e42.10");
    expect(cramdleGame.decodeNotation(parsed!.notation)).toEqual({
      summaryLabel: "54.64 m²",
      grid: ["\u23F1\uFE0F 54.64 m²", "🔮 42.10 m²"],
      metadata: { timedArea: 54.64, endlessArea: 42.1 },
    });
  });

  it("handles locale decimal commas, thousands separators, no VS16, and m2 fallback", () => {
    const euro = "Cramdle #1.024\n\u23F1 1.234,50 m2\n🔮 980,00 m²";
    const parsed = cramdleGame.parse(euro);
    expect(parsed).not.toBeNull();
    expect(parsed?.puzzleNumber).toBe(1024);
    expect(parsed?.score).toBe(1234.5);
    expect(parsed?.notation).toBe("crd1234.50/e980.00");

    for (const num of ["1,024", "1 024", "1\u00a0024", "1\u202f024", "1.024", "1'024"]) {
      const p = cramdleGame.parse(`Cramdle #${num} 📦\n\u23F1\uFE0F 11.81 m²`);
      expect(p?.puzzleNumber).toBe(1024);
    }
  });

  it("merges Timed-only and Timed+Endless keeping the smaller area for each", () => {
    const merged = cramdleGame.mergeNotation!("crd54.64", "crd54.64/e42.10");
    expect(merged).toEqual({
      notation: "crd54.64/e42.10",
      score: 54.64,
      maxScore: 100,
      won: true,
    });

    const improved = cramdleGame.mergeNotation!("crd54.64/e42.10", "crd49.00/e45.00");
    expect(improved).toEqual({
      notation: "crd49.00/e42.10",
      score: 49,
      maxScore: 100,
      won: true,
    });
  });

  it("rejects missing or non-positive timed area", () => {
    expect(cramdleGame.parse("Cramdle #81 📦\n🔮 42.10 m²")).toBeNull();
    expect(cramdleGame.parse("Cramdle #81 📦\n\u23F1\uFE0F 0.00 m²")).toBeNull();
    expect(cramdleGame.parse("Cramdle #81 📦\n\u23F1\uFE0F -5.00 m²")).toBeNull();
  });

  it("round-trips through nativeShare", () => {
    const timed = cramdleGame.parse(TIMED_ONLY)!;
    const sharedTimed = formatNativeShareText(timed);
    expect(sharedTimed).toBe(TIMED_ONLY);
    expect(cramdleGame.parse(sharedTimed)).toEqual(timed);

    const both = cramdleGame.parse(TIMED_AND_ENDLESS)!;
    const sharedBoth = formatNativeShareText(both);
    expect(sharedBoth).toBe(TIMED_AND_ENDLESS);
    expect(cramdleGame.parse(sharedBoth)).toEqual(both);
  });
});
