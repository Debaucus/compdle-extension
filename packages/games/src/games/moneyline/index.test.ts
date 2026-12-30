import { describe, expect, it } from "vitest";
import { moneylineGame } from "./index.js";

describe("moneyline parser", () => {
  it("parses Moneyline daily share text and roundtrips notation", () => {
    const sample = [
      "💸 Moneyline #293",
      "760/1000",
      "",
      "🟩🟩🟥🟩🟩🟩🟥🟩",
      "",
      "https://www.fromthethink.com/moneyline",
    ].join("\n");

    const parsed = moneylineGame.parse(sample);
    expect(parsed).not.toBeNull();
    expect(parsed?.puzzleNumber).toBe(293);
    expect(parsed?.puzzleDate).toBe("2026-11-18");
    expect(parsed?.score).toBe(760);
    expect(parsed?.maxScore).toBe(1000);
    expect(parsed?.won).toBe(true);
    expect(parsed?.notation).toBe("ml760/1000:GGRGGGRG");

    const decoded = moneylineGame.decodeNotation(parsed!.notation);
    expect(decoded?.summaryLabel).toBe("760/1000");
    expect(decoded?.grid).toEqual(["🟩🟩🟥🟩🟩🟩🟥🟩"]);
  });
});
