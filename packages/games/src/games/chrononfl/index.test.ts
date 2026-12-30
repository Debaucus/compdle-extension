import { describe, expect, it } from "vitest";
import { chrononflGame } from "./index.js";

describe("chrononflGame", () => {
  it("parses Chrono NFL share text", () => {
    const sample =
      "🥇 CHRONO: NFL 🏈  #1565\n\n🟢🟢🟢🟢🟢\n\n⏱: 14.2\n🔥: 6\nhttps://nfl.chrono.quest";
    const parsed = chrononflGame.parse(sample);
    expect(parsed).not.toBeNull();
    expect(parsed?.puzzleNumber).toBe(1565);
    expect(parsed?.puzzleDate).toBe("2026-12-24");
    expect(parsed?.score).toBe(1);
    expect(parsed?.won).toBe(true);
    expect(parsed?.metadata.seconds).toBe(14.2);
    expect(parsed?.notation).toBe("cnf1t142:GGGGG");
    expect(
      chrononflGame.decodeNotation(parsed!.notation, 1)?.summaryLabel,
    ).toBe("1/3");
  });

  it("handles loss and puzzle #1 epoch date", () => {
    const lost = chrononflGame.parse(
      "😬 CHRONO: NFL 🏈  #1\n\n⚪️🟢⚪️⚪️⚪️\n⚪️🟢🟢⚪️⚪️\n⚪️🟢🟢🟢⚪️\n\n⏱: 39.5\n🔥: 0\nhttps://nfl.chrono.quest",
    );
    expect(lost?.puzzleDate).toBe("2022-09-12");
    expect(lost?.won).toBe(false);
    expect(lost?.score).toBe(4);
    expect(lost?.summaryLabel).toBe("X/3");
  });
});
