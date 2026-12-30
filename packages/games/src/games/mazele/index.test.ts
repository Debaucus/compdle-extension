import { describe, expect, it } from "vitest";
import { mazeleGame } from "./index.js";

describe("mazele parser", () => {
  it("parses Mazele share text and roundtrips notation", () => {
    const sample =
      "Mazele 1331 2/6\n\n⬇️⬛️🟨🟩⬛️\n➡️🟨⬛️🟩⬛️\n⬇️🟩🟩🟩🟩\n➡️🟩🟩🟩🟩\n\nhttps://mazele.io/";
    const parsed = mazeleGame.parse(sample);
    expect(parsed).not.toBeNull();
    expect(parsed?.puzzleNumber).toBe(1331);
    expect(parsed?.puzzleDate).toBe("2026-11-18");
    expect(parsed?.score).toBe(2);
    expect(parsed?.won).toBe(true);
    expect(parsed?.notation).toBe("mz2:DKYGK/RYKGK/DGGGG/RGGGG");
    expect(mazeleGame.decodeNotation(parsed!.notation)?.grid).toEqual([
      "⬇️⬛️🟨🟩⬛️",
      "➡️🟨⬛️🟩⬛️",
      "⬇️🟩🟩🟩🟩",
      "➡️🟩🟩🟩🟩",
    ]);
  });
});
