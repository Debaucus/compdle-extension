import { describe, expect, it } from "vitest";
import { kuromasuGame } from "./index.js";

describe("kuromasu parser", () => {
  it("parses Kuromasu Small share text and roundtrips notation", () => {
    const sample =
      "Kuromasu Small #240\nFinal score: ★★★\nTime: 1 minute, 42 seconds!\nhttps://nibble.games/kuromasu/kuromasu-small.html";
    const parsed = kuromasuGame.parse(sample);
    expect(parsed).not.toBeNull();
    expect(parsed?.puzzleNumber).toBe(240);
    expect(parsed?.score).toBe(102);
    expect(parsed?.won).toBe(true);
    expect(parsed?.notation).toBe("kr102:s3");
    expect(kuromasuGame.decodeNotation(parsed!.notation)?.summaryLabel).toBe("1:42 (★★★)");
  });
});
