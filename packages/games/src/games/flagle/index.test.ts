import { describe, expect, it } from "vitest";
import { flagleGame } from "./index.js";

describe("flagle parser", () => {
  it("parses winning Flagle share text and roundtrips notation", () => {
    const sample = "#Flagle #1731 (18.11.2026) 4/6\n🟥🟥🟩\n🟩🟩🟩\nhttps://www.flagle.io";
    const parsed = flagleGame.parse(sample);
    expect(parsed).not.toBeNull();
    expect(parsed?.puzzleNumber).toBe(1731);
    expect(parsed?.puzzleDate).toBe("2026-11-18");
    expect(parsed?.score).toBe(4);
    expect(parsed?.won).toBe(true);
    expect(parsed?.notation).toBe("fl4/6:RRGGGG");
    expect(flagleGame.decodeNotation(parsed!.notation)?.grid).toEqual(["🟥🟥🟩", "🟩🟩🟩"]);
  });

  it("parses losing Flagle share text", () => {
    const sample = "#Flagle #1731 (18.11.2026) X/6\n🟥🟥🟥\n🟥🟥🟥\nhttps://www.flagle.io";
    const parsed = flagleGame.parse(sample);
    expect(parsed?.won).toBe(false);
    expect(parsed?.score).toBe(7);
    expect(parsed?.notation).toBe("flX/6:RRRRRR");
  });
});
