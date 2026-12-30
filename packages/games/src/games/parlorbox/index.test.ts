import { describe, expect, it } from "vitest";
import { parlorboxGame } from "./index.js";

describe("parlorbox parser", () => {
  it("parses Parlor Box share text and roundtrips notation", () => {
    const sample = "Parlor Box #150\n🟩🟩🟨🟩🟥\nhttps://parlorbox.com";
    const parsed = parlorboxGame.parse(sample);
    expect(parsed).not.toBeNull();
    expect(parsed?.puzzleNumber).toBe(150);
    expect(parsed?.score).toBe(3);
    expect(parsed?.won).toBe(false);
    expect(parsed?.notation).toBe("pb3:GGYGR");
    expect(parlorboxGame.decodeNotation(parsed!.notation)?.grid).toEqual(["🟩🟩🟨🟩🟥"]);
  });
});
