import { describe, expect, it } from "vitest";
import { dailysalamiGame } from "./index.js";

describe("dailysalamiGame", () => {
  it("parses winning share text", () => {
    const sample =
      "Daily Salami · Dec 24, 2026\nSolved on turn 3/4\n🟥🟥🟩⬜\nhttps://dailysalami.com";
    const parsed = dailysalamiGame.parse(sample);
    expect(parsed).not.toBeNull();
    expect(parsed?.puzzleDate).toBe("2026-12-24");
    expect(parsed?.puzzleNumber).toBe(20261224);
    expect(parsed?.won).toBe(true);
    expect(parsed?.score).toBe(3);
    expect(parsed?.notation).toBe("slm3/4:RRGW");
    expect(
      dailysalamiGame.decodeNotation(parsed!.notation, 1)?.summaryLabel,
    ).toBe("3/4");
  });

  it("parses loss share text", () => {
    const loss = dailysalamiGame.parse(
      "Daily Salami · Dec 24, 2026\nOut of turns - 4/4\n🟥🟥🟥🟥\nhttps://dailysalami.com",
    );
    expect(loss?.won).toBe(false);
    expect(loss?.score).toBe(5);
    expect(loss?.notation).toBe("slmX/4:RRRR");
  });
});
