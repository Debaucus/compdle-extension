import { describe, expect, it } from "vitest";
import { doctordleGame } from "./index.js";

describe("doctordleGame", () => {
  it("parses winning share text", () => {
    const sample =
      "Doctordle #526\n🏥 🟥 🟥 🟩 ⬛ ⬛ ⬛\n\nhttps://doctordle.org";
    const parsed = doctordleGame.parse(sample);
    expect(parsed).not.toBeNull();
    expect(parsed?.puzzleNumber).toBe(526);
    expect(parsed?.puzzleDate).toBe("2026-12-24");
    expect(parsed?.won).toBe(true);
    expect(parsed?.score).toBe(3);
    expect(parsed?.notation).toBe("dct3/6:RRGBBB");
    expect(
      doctordleGame.decodeNotation(parsed!.notation, 1)?.summaryLabel,
    ).toBe("3/6");
  });

  it("parses puzzle #1 and loss", () => {
    const loss = doctordleGame.parse(
      "Doctordle #1\n🏥 🟥 🟥 🟥 🟥 🟥 🟥\n\nhttps://doctordle.org",
    );
    expect(loss?.puzzleDate).toBe("2025-07-17");
    expect(loss?.won).toBe(false);
    expect(loss?.score).toBe(7);
    expect(loss?.notation).toBe("dctX/6:RRRRRR");
  });
});
