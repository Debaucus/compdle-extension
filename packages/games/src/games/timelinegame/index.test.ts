import { describe, expect, it } from "vitest";
import { timelinegameGame } from "./index.js";

describe("timelinegame parser", () => {
  it("parses TimeLine Game share text and roundtrips notation", () => {
    const sample =
      "⌛ TimeLine Game - 11/18/2026\n\n🟩🟩🟥🟩🟩 🎯⚡\n🔥 Current Streak: 4\n\nCan you beat my score? Play now at playtimeline.com!";
    const parsed = timelinegameGame.parse(sample);
    expect(parsed).not.toBeNull();
    expect(parsed?.puzzleDate).toBe("2026-11-18");
    expect(parsed?.score).toBe(4);
    expect(parsed?.won).toBe(false);
    expect(parsed?.notation).toBe("tl4:GGRGG");
    expect(timelinegameGame.decodeNotation(parsed!.notation)?.grid).toEqual(["🟩🟩🟥🟩🟩"]);
  });
});
