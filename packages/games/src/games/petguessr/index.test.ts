import { describe, expect, it } from "vitest";
import { petguessrGame } from "./index.js";

describe("petguessrGame", () => {
  it("parses PetGuessr share text and roundtrips notation", () => {
    const sample =
      "PetGuessr #164 — 8/10\n🐶🐱❌🐶🐱\n🐶❌🐶🐱🐱\nhttps://petguessr.com";
    const parsed = petguessrGame.parse(sample);
    expect(parsed).not.toBeNull();
    expect(parsed?.puzzleNumber).toBe(164);
    expect(parsed?.puzzleDate).toBe("2026-12-24");
    expect(parsed?.score).toBe(8);
    expect(parsed?.won).toBe(true);
    expect(parsed?.notation).toBe("ptg8:DCXDC/DXDCC");
    const decoded = petguessrGame.decodeNotation(parsed!.notation, 1);
    expect(decoded?.summaryLabel).toBe("8/10");
    expect(decoded?.grid).toEqual(["🐶🐱❌🐶🐱", "🐶❌🐶🐱🐱"]);
  });

  it("handles 0/10 loss and puzzle #1 epoch date", () => {
    const zero = petguessrGame.parse(
      "PetGuessr #1 — 0/10\n❌❌❌❌❌\n❌❌❌❌❌\nhttps://petguessr.com",
    );
    expect(zero?.puzzleDate).toBe("2026-07-14");
    expect(zero?.score).toBe(0);
    expect(zero?.won).toBe(false);
    expect(zero?.notation).toBe("ptg0:XXXXX/XXXXX");
  });

  it("rejects unrelated share text", () => {
    expect(petguessrGame.parse("Wordle 1234 3/6\n🟩🟩🟩🟩🟩")).toBeNull();
  });
});
