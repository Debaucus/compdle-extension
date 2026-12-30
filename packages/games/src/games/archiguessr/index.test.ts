import { describe, expect, it } from "vitest";
import { getPuzzleNumberForDate } from "../../normalize.js";
import { archiguessrGame } from "./index.js";

describe("archiguessrGame", () => {
  it("parses a winning 6-try share text", () => {
    const sample = `ArchiGuesser #1637
🏛 🟥 🟥 🟩 ⬛ ⬛ ⬛

https://archiguesser.com/replay/1637`;
    const parsed = archiguessrGame.parse(sample);
    expect(parsed).not.toBeNull();
    expect(parsed?.gameSlug).toBe("archiguessr");
    expect(parsed?.puzzleNumber).toBe(1637);
    expect(parsed?.puzzleDate).toBe("2026-12-24");
    expect(parsed?.score).toBe(3);
    expect(parsed?.won).toBe(true);
    expect(parsed?.summaryLabel).toBe("3/6");
    expect(parsed?.notation).toBe("arg3m6:RRGBBB");
  });

  it("parses a losing anonymous 3-try share text", () => {
    const sample = `ArchiGuesser #1
🏛 🟥 🟥 🟥

https://archiguesser.com/replay/1`;
    const parsed = archiguessrGame.parse(sample);
    expect(parsed).not.toBeNull();
    expect(parsed?.puzzleNumber).toBe(1);
    expect(parsed?.puzzleDate).toBe("2022-07-02");
    expect(parsed?.score).toBe(4);
    expect(parsed?.won).toBe(false);
    expect(parsed?.summaryLabel).toBe("X/3");
    expect(parsed?.notation).toBe("argXm3:RRR");
  });

  it("computes puzzle #1 on 2022-07-02", () => {
    expect(getPuzzleNumberForDate(archiguessrGame.epochDate, "2022-07-02")).toBe(1);
    expect(getPuzzleNumberForDate(archiguessrGame.epochDate, "2026-12-24")).toBe(1637);
  });
});
