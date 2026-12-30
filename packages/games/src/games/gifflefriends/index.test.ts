import { describe, expect, it } from "vitest";
import { gifflefriendsGame } from "./index.js";

describe("gifflefriendsGame", () => {
  it("parses winning share text", () => {
    const sample = "#gifflefriends1282 ☕ 3/6\n\n🟥🟨🟩⬛⬛⬛\n\ngiffle.com/friends";
    const parsed = gifflefriendsGame.parse(sample);
    expect(parsed).not.toBeNull();
    expect(parsed?.puzzleNumber).toBe(1282);
    expect(parsed?.puzzleDate).toBe("2026-12-23");
    expect(parsed?.won).toBe(true);
    expect(parsed?.score).toBe(3);
    expect(parsed?.notation).toBe("gf3/6:RYGBBB");
    expect(
      gifflefriendsGame.decodeNotation(parsed!.notation, 1)?.summaryLabel,
    ).toBe("3/6");
  });

  it("parses loss share text and puzzle #1", () => {
    const loss = gifflefriendsGame.parse(
      "#gifflefriends1 ☕ X/6\n\n🟥🟨🟥🟨🟥🟥\n\ngiffle.com/friends",
    );
    expect(loss?.puzzleDate).toBe("2023-06-21");
    expect(loss?.won).toBe(false);
    expect(loss?.score).toBe(7);
    expect(loss?.notation).toBe("gfX/6:RYRYRR");
  });
});
