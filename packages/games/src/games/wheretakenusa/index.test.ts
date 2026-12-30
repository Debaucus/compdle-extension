import { describe, expect, it } from "vitest";
import { wheretakenusaGame } from "./index.js";

describe("wheretakenusa parser", () => {
  it("parses WhereTaken USA share text with stars and roundtrips notation", () => {
    const sample =
      "📷 #WhereTaken🇺🇸 #1344 (18.11.2026) 3/6\n🟦⬜↗️\n🟦🟥↙️\n🟦🟦🎉\n⭐⭐\n\nhttps://wheretakenusa.teuteuf.fr";
    const parsed = wheretakenusaGame.parse(sample);
    expect(parsed).not.toBeNull();
    expect(parsed?.puzzleNumber).toBe(1344);
    expect(parsed?.puzzleDate).toBe("2026-11-18");
    expect(parsed?.score).toBe(3);
    expect(parsed?.won).toBe(true);
    expect(parsed?.notation).toBe("wu3:BW1/BR5/BBJ:s2");
    expect(wheretakenusaGame.decodeNotation(parsed!.notation)?.grid).toEqual([
      "🟦⬜↗️",
      "🟦🟥↙️",
      "🟦🟦🎉",
      "⭐⭐",
    ]);
  });
});
