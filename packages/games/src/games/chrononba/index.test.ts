import { describe, expect, it } from "vitest";
import { chrononbaGame } from "./index.js";

describe("chrononbaGame", () => {
  it("parses Chrono NBA share text (matching live site template)", () => {
    const sample =
      "🥈 CHRONO: BASKETBALL 🏈  #1565\n\n🟢⚪️🟢🟢🟢\n🟢🟢🟢🟢🟢\n\n⏱: 18.4\n🔥: 3\nhttps://nfl.chrono.quest";
    const parsed = chrononbaGame.parse(sample);
    expect(parsed).not.toBeNull();
    expect(parsed?.puzzleNumber).toBe(1565);
    expect(parsed?.puzzleDate).toBe("2026-12-24");
    expect(parsed?.score).toBe(2);
    expect(parsed?.won).toBe(true);
    expect(parsed?.metadata.seconds).toBe(18.4);
    expect(parsed?.notation).toBe("cnb2t184:GWGGG/GGGGG");
    expect(
      chrononbaGame.decodeNotation(parsed!.notation, 1)?.summaryLabel,
    ).toBe("2/3");
  });

  it("handles loss and puzzle #1 epoch date", () => {
    const lost = chrononbaGame.parse(
      "😬 CHRONO: BASKETBALL 🏀  #1\n\n⚪️🟢⚪️⚪️⚪️\n⚪️🟢🟢⚪️⚪️\n⚪️🟢🟢🟢⚪️\n\n⏱: 42.0\n🔥: 0\nhttps://chrono.quest/basketball.html",
    );
    expect(lost?.puzzleDate).toBe("2022-09-12");
    expect(lost?.won).toBe(false);
    expect(lost?.score).toBe(4);
    expect(lost?.summaryLabel).toBe("X/3");
  });
});
