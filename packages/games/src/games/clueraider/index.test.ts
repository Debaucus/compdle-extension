import { describe, expect, it } from "vitest";
import { clueraiderGame } from "./index.js";

describe("clueraider parser", () => {
  it("parses Clue Raider share text and roundtrips notation", () => {
    const sample =
      "Clue Raider #323 solved\nRelic recovered : Golden Scarab\n\n🟢🟢🟢 · ⏱ 1:23 · 🔥 4\n\nhttps://clueraider.com";
    const parsed = clueraiderGame.parse(sample);
    expect(parsed).not.toBeNull();
    expect(parsed?.puzzleNumber).toBe(323);
    expect(parsed?.puzzleDate).toBe("2026-11-18");
    expect(parsed?.puzzleTitle).toBe("Golden Scarab");
    expect(parsed?.score).toBe(83);
    expect(parsed?.notation).toBe("cr83:3g0r");
    expect(clueraiderGame.decodeNotation(parsed!.notation)?.grid).toEqual(["🟢🟢🟢 · ⏱ 1:23"]);
  });

  it("parses podium share text", () => {
    const sample = "Clue Raider #323 solved\nRelic recovered : Jade Mask\n\n🥇 1st · ⏱ 0:52\n\nhttps://clueraider.com";
    const parsed = clueraiderGame.parse(sample);
    expect(parsed).not.toBeNull();
    expect(parsed?.score).toBe(52);
    expect(parsed?.notation).toBe("cr52:p1");
  });
});
