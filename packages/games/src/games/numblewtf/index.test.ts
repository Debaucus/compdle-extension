import { describe, expect, it } from "vitest";
import { numblewtfGame } from "./index.js";

describe("numblewtfGame", () => {
  it("parses solved daily share with duration", () => {
    const sample = [
      "Numble #1774",
      "SOLVED: ✅",
      "Numbers used: 5/6",
      "Final answer: 432",
      "1m 12.345s",
      "https://numble.wtf",
    ].join("\n");
    const parsed = numblewtfGame.parse(sample);
    expect(parsed).not.toBeNull();
    expect(parsed?.puzzleNumber).toBe(1774);
    expect(parsed?.puzzleDate).toBe("2026-12-23");
    expect(parsed?.won).toBe(true);
    expect(parsed?.score).toBe(5);
    expect(parsed?.notation).toBe("nw1:5-6:432:72345");
    expect(numblewtfGame.decodeNotation(parsed!.notation, 1)?.summaryLabel).toBe(
      "5/6 numbers",
    );
  });

  it("parses unsolved share and rejects Bonus Numble and Number Waffle", () => {
    const loss = numblewtfGame.parse(
      "Numble #1\nSOLVED: ❌\nNumbers used: 4/6\nFinal answer: 100\nhttps://numble.wtf",
    );
    expect(loss?.puzzleDate).toBe("2022-02-14");
    expect(loss?.won).toBe(false);
    expect(loss?.score).toBe(7);
    expect(loss?.notation).toBe("nw0:4-6:100");

    expect(
      numblewtfGame.parse(
        "Bonus Numble #10\nSOLVED: ✅\nNumbers used: 6/6\nFinal answer: 500\nhttps://numble.wtf/bonus",
      ),
    ).toBeNull();

    expect(
      numblewtfGame.parse("#numble123 5/5\n🟩🟩🟩🟩🟩\n🟩⬜🟩⬜🟩\n🟩🟩🟩🟩🟩"),
    ).toBeNull();
  });
});
