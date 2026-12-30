import { describe, expect, it } from "vitest";
import { getPuzzleNumberForDate } from "../../normalize.js";
import { coastleGame } from "./index.js";

describe("coastleGame", () => {
  it("parses a winning share text", () => {
    const sample = `Coastle 1375 3/6
🟥🟥⬆️⬇️⬆️⬇️🟩
🟥🟩⬇️⬆️🟩🟩🟩
🟩🟩🟩🟩🟩🟩🟩`;
    const parsed = coastleGame.parse(sample);
    expect(parsed).not.toBeNull();
    expect(parsed?.gameSlug).toBe("coastle");
    expect(parsed?.puzzleNumber).toBe(1375);
    expect(parsed?.puzzleDate).toBe("2026-12-24");
    expect(parsed?.score).toBe(3);
    expect(parsed?.won).toBe(true);
    expect(parsed?.summaryLabel).toBe("3/6");
    expect(parsed?.notation).toBe("cst3:RRUDUDG/RGDUGGG/GGGGGGG");
  });

  it("parses a losing share text", () => {
    const sample = `Coastle 1 X/6
🟥🟥⬆️⬆️⬇️🟥🟥
🟥🟥⬆️⬇️🟥🟥🟥
🟥🟩⬆️⬇️🟥🟥🟥
🟥🟩🟩⬇️🟥🟥🟥
🟥🟩🟩🟩⬆️🟥🟥
🟥🟩🟩🟩⬇️🟥🟥`;
    const parsed = coastleGame.parse(sample);
    expect(parsed).not.toBeNull();
    expect(parsed?.puzzleNumber).toBe(1);
    expect(parsed?.puzzleDate).toBe("2023-03-21");
    expect(parsed?.score).toBe(7);
    expect(parsed?.won).toBe(false);
    expect(parsed?.summaryLabel).toBe("X/6");
  });

  it("computes puzzle #1 on 2023-03-21", () => {
    expect(getPuzzleNumberForDate(coastleGame.epochDate, "2023-03-21")).toBe(1);
  });
});
