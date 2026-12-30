import { describe, expect, it } from "vitest";
import { top5triviaGame } from "./index.js";

describe("top5triviaGame", () => {
  it("parses Top 5 win share text and roundtrips notation", () => {
    const sample =
      "Top 5 NFL QBs (#1035)\n🟥🟧🟨🟩🟦\nhttps://topfivetrivia.com/?utm_medium=share";
    const parsed = top5triviaGame.parse(sample);
    expect(parsed).not.toBeNull();
    expect(parsed?.puzzleNumber).toBe(1035);
    expect(parsed?.puzzleDate).toBe("2026-12-25");
    expect(parsed?.score).toBe(5);
    expect(parsed?.won).toBe(true);
    expect(parsed?.notation).toBe("t5t5:ROYGB");
    const decoded = top5triviaGame.decodeNotation(parsed!.notation, 1);
    expect(decoded?.summaryLabel).toBe("5/5");
    expect(decoded?.grid).toEqual(["🟥🟧🟨🟩🟦"]);
  });

  it("handles partial score and puzzle #1 epoch date", () => {
    const partial = top5triviaGame.parse(
      "Top 5 Countries (#1)\n🟥⬜🟨⬜🟦\nhttps://topfivetrivia.com/?utm_medium=share",
    );
    expect(partial?.puzzleDate).toBe("2024-02-25");
    expect(partial?.score).toBe(3);
    expect(partial?.won).toBe(false);
    expect(partial?.notation).toBe("t5t3:RWYWB");
  });
});
