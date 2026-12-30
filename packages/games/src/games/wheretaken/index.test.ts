import { describe, expect, it } from "vitest";
import { wheretakenGame } from "./index.js";

describe("wheretaken parser", () => {
  it("parses WhereTaken World share text with stars and roundtrips notation", () => {
    const sample =
      "📷 #WhereTaken🌎 #1360 (18.11.2026) 4/6\n🟦⬜↗️\n🟦🟨↙️\n🟦🟦➡️\n🟦🟦🎉\n⭐⭐\n\nhttps://wheretaken.teuteuf.fr";
    const parsed = wheretakenGame.parse(sample);
    expect(parsed).not.toBeNull();
    expect(parsed?.puzzleNumber).toBe(1360);
    expect(parsed?.puzzleDate).toBe("2026-11-18");
    expect(parsed?.score).toBe(4);
    expect(parsed?.won).toBe(true);
    expect(parsed?.notation).toBe("wt4:BW1/BY5/BB2/BBJ:s2");
    expect(wheretakenGame.decodeNotation(parsed!.notation)?.grid).toEqual([
      "🟦⬜↗️",
      "🟦🟨↙️",
      "🟦🟦➡️",
      "🟦🟦🎉",
      "⭐⭐",
    ]);
  });

  it("parses HardMode loss share text", () => {
    const sample =
      "📷 #WhereTaken🌎 #1360 (18.11.2026) X/6#HardMode\n⬜⬆️\n⬜⬇️\n⬜⬅️\n⬜➡️\n⬜↗️\n⬜↘️\n\nhttps://wheretaken.teuteuf.fr";
    const parsed = wheretakenGame.parse(sample);
    expect(parsed).not.toBeNull();
    expect(parsed?.won).toBe(false);
    expect(parsed?.score).toBe(7);
    expect(parsed?.metadata?.difficulty).toBe("hard");
    expect(parsed?.notation).toBe("wtXh:W0/W4/W6/W2/W1/W3");
  });
});
