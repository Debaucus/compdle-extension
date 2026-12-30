import { describe, expect, it } from "vitest";
import { steamdleGame } from "./index.js";

describe("steamdleGame", () => {
  it("parses a winning share text", () => {
    const sample = `Steamdle · Dec 24, 2026 · 3/6
🟥⬜🟩

I guessed the Steam game in 3 clues. Can you beat me?
https://steamdle.com/?utm_source=player_share&share_date=2026-12-24`;
    const parsed = steamdleGame.parse(sample);
    expect(parsed).not.toBeNull();
    expect(parsed?.gameSlug).toBe("steamdle");
    expect(parsed?.puzzleDate).toBe("2026-12-24");
    expect(parsed?.score).toBe(3);
    expect(parsed?.won).toBe(true);
    expect(parsed?.summaryLabel).toBe("3/6");
    expect(parsed?.notation).toBe("stm3m6:RWG");
  });

  it("parses a losing share text", () => {
    const sample = `Steamdle · Dec 23, 2026 · X/6
🟥⬜🟥🟥⬜🟥

This Steam game stumped me. Can you solve it?
https://steamdle.com/?utm_source=player_share&share_date=2026-12-23`;
    const parsed = steamdleGame.parse(sample);
    expect(parsed).not.toBeNull();
    expect(parsed?.puzzleDate).toBe("2026-12-23");
    expect(parsed?.score).toBe(7);
    expect(parsed?.won).toBe(false);
    expect(parsed?.summaryLabel).toBe("X/6");
    expect(parsed?.notation).toBe("stmXm6:RWRRWR");
  });
});
