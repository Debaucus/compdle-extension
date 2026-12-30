import { describe, expect, it } from "vitest";
import { timingleGame } from "./index.js";

describe("timingle parser", () => {
  it("parses positive and negative Timingle share text", () => {
    const sample = "Timingle #412\n+0.15 seconds\n\nhttps://www.timingle.com";
    const parsed = timingleGame.parse(sample);
    expect(parsed).not.toBeNull();
    expect(parsed?.puzzleNumber).toBe(412);
    expect(parsed?.puzzleDate).toBe("2026-11-18");
    expect(parsed?.score).toBe(0.15);
    expect(parsed?.notation).toBe("tm+:15");
    expect(timingleGame.decodeNotation(parsed!.notation)?.grid).toEqual(["+0.15 seconds"]);

    const neg = timingleGame.parse("Timingle #412\n-0.42 seconds\n\nhttps://www.timingle.com");
    expect(neg?.score).toBe(0.42);
    expect(neg?.summaryLabel).toBe("-0.42s");
    expect(neg?.notation).toBe("tm-:42");
  });
});
