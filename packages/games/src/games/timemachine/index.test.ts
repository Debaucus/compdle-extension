import { describe, expect, it } from "vitest";
import { timemachineGame } from "./index.js";

describe("timemachineGame", () => {
  it("parses Time Machine win share text", () => {
    const sample =
      "Time Machine (2026-12-24)\n3/6 ✨\n\n🟥⬆️\n🟥⬇️\n🟩\n\nhttps://boxscore.email/games/time-machine";
    const parsed = timemachineGame.parse(sample);
    expect(parsed).not.toBeNull();
    expect(parsed?.puzzleDate).toBe("2026-12-24");
    expect(parsed?.puzzleNumber).toBe(20261224);
    expect(parsed?.score).toBe(3);
    expect(parsed?.won).toBe(true);
    expect(parsed?.notation).toBe("tmm3:UDC");
    const decoded = timemachineGame.decodeNotation(parsed!.notation, 1);
    expect(decoded?.summaryLabel).toBe("3/6");
    expect(decoded?.grid).toEqual(["🟥⬆️", "🟥⬇️", "🟩"]);
  });

  it("handles 6-guess loss", () => {
    const sample =
      "Time Machine (2026-11-05)\nX/6\n\n🟥⬆️\n🟥⬆️\n🟥⬇️\n🟥⬇️\n🟥⬆️\n🟥⬇️\n\nhttps://boxscore.email/games/time-machine";
    const parsed = timemachineGame.parse(sample);
    expect(parsed?.puzzleDate).toBe("2026-11-05");
    expect(parsed?.won).toBe(false);
    expect(parsed?.score).toBe(7);
    expect(parsed?.summaryLabel).toBe("X/6");
    expect(parsed?.notation).toBe("tmmX:UUDDUD");
  });
});
