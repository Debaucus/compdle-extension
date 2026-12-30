import { describe, expect, it } from "vitest";
import { energleGame } from "./index.js";

describe("energle parser", () => {
  it("parses Energle daily share text and roundtrips notation", () => {
    const sample = "Energle ⚡ #170 4/6 🟥🟧🟨🟩 https://energle.org";
    const parsed = energleGame.parse(sample);
    expect(parsed).not.toBeNull();
    expect(parsed?.puzzleNumber).toBe(170);
    expect(parsed?.puzzleDate).toBe("2026-11-18");
    expect(parsed?.score).toBe(4);
    expect(parsed?.won).toBe(true);
    expect(parsed?.notation).toBe("en4/6:ROYG");
    expect(energleGame.decodeNotation(parsed!.notation)?.grid).toEqual(["🟥🟧🟨🟩"]);
  });

  it("parses losing Energle share text", () => {
    const parsed = energleGame.parse("Energle ⚡ #170 X/6 🟥🟥🟧🟨🟧🟥 https://energle.org");
    expect(parsed?.won).toBe(false);
    expect(parsed?.score).toBe(7);
    expect(parsed?.summaryLabel).toBe("X/6");
    expect(parsed?.notation).toBe("enX/6:RROYOR");
  });
});
