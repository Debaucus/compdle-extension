import { describe, expect, it } from "vitest";
import { ophexGame } from "./index.js";

describe("ophexGame", () => {
  it("parses completion share with no undos", () => {
    const sample =
      "I completed #Ophex #607 with no undos\n\nhttps://www.andrewt.net/puzzles/ophex";
    const parsed = ophexGame.parse(sample);
    expect(parsed).not.toBeNull();
    expect(parsed?.puzzleNumber).toBe(607);
    expect(parsed?.puzzleDate).toBe("2026-12-23");
    expect(parsed?.won).toBe(true);
    expect(parsed?.score).toBe(1);
    expect(parsed?.metadata?.undos).toBe(0);
    expect(parsed?.notation).toBe("ox1:u0");
    expect(ophexGame.decodeNotation(parsed!.notation, 1)?.summaryLabel).toBe(
      "Completed (0 undos)",
    );
  });

  it("parses singular, plural, and omitted undo counts", () => {
    const one = ophexGame.parse(
      "I completed #Ophex #12 with 1 undo\n\nhttps://www.andrewt.net/puzzles/ophex?p=12",
    );
    expect(one?.notation).toBe("ox1:u1");
    expect(one?.metadata?.undos).toBe(1);

    const many = ophexGame.parse("I completed #Ophex #42 with 5 undos");
    expect(many?.notation).toBe("ox1:u5");
    expect(ophexGame.decodeNotation("ox1:u5", 1)?.summaryLabel).toBe(
      "Completed (5 undos)",
    );

    const plain = ophexGame.parse("I completed #Ophex #1");
    expect(plain?.puzzleDate).toBe("2025-04-26");
    expect(plain?.notation).toBe("ox1");
    expect(ophexGame.decodeNotation("ox1", 1)?.summaryLabel).toBe("Completed");
  });
});
