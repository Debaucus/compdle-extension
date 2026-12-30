import { describe, expect, it } from "vitest";
import { thrulineGame } from "./index.js";

describe("thrulineGame", () => {
  it("parses Thruline win share text and roundtrips notation", () => {
    const sample =
      "Thruline 2026-12-24\n🟥🟥\n➖➖⬛\n✅⬛\nhttps://cyllibi.com/thruline";
    const parsed = thrulineGame.parse(sample);
    expect(parsed).not.toBeNull();
    expect(parsed?.puzzleDate).toBe("2026-12-24");
    expect(parsed?.puzzleNumber).toBe(20261224);
    expect(parsed?.score).toBe(3);
    expect(parsed?.won).toBe(true);
    expect(parsed?.notation).toBe("thl3:RRGKK");
    const decoded = thrulineGame.decodeNotation(parsed!.notation, 1);
    expect(decoded?.summaryLabel).toBe("3/5");
    expect(decoded?.grid).toEqual(["🟥🟥", "➖➖⬛", "✅⬛"]);
  });

  it("handles 5-guess win and loss", () => {
    const five = thrulineGame.parse(
      "Thruline 2026-12-20\n🟥🟥\n➖➖✅\n🟥🟥\nhttps://cyllibi.com/thruline",
    );
    expect(five?.score).toBe(5);
    expect(five?.won).toBe(true);
    const loss = thrulineGame.parse(
      "Thruline 2026-12-21\n🟥🟥\n➖➖🟥\n🟥🟥\nhttps://cyllibi.com/thruline/archive/2026-12-21",
    );
    expect(loss?.won).toBe(false);
    expect(loss?.score).toBe(6);
    expect(loss?.summaryLabel).toBe("X/5");
  });
});
