import { describe, expect, it } from "vitest";
import { costcodleGame } from "./index.js";

describe("costcodleGame parser", () => {
  it("parses a live Costcodle Classic winning share for current puzzle date", () => {
    const sample = `Costcodle Classic #1156 3/6
⬆️🟥
⬇️🟨
✅

Play now at https://www.costcodle.com`;

    const parsed = costcodleGame.parse(sample);
    expect(parsed).not.toBeNull();
    expect(parsed?.gameSlug).toBe("costcodle");
    expect(parsed?.puzzleNumber).toBe(1156);
    expect(parsed?.puzzleDate).toBe("2026-11-18");
    expect(parsed?.score).toBe(3);
    expect(parsed?.maxScore).toBe(6);
    expect(parsed?.won).toBe(true);
    expect(parsed?.summaryLabel).toBe("3/6");
    expect(parsed?.metadata).toEqual({ attempts: 3 });
    expect(parsed?.notation).toBe("3:UR/DY/C");
    expect(parsed?.grid).toEqual(["⬆️🟥", "⬇️🟨", "✅"]);

    const decoded = costcodleGame.decodeNotation(parsed!.notation);
    expect(decoded).toEqual({
      summaryLabel: "3/6",
      grid: ["⬆️🟥", "⬇️🟨", "✅"],
      metadata: { attempts: 3 },
    });
  });

  it("still parses legacy Costcodle shares without 'Classic'", () => {
    const sample = `Costcodle #1156 3/6
⬆️🟥
⬇️🟨
🟩
https://costcodle.com`;

    const parsed = costcodleGame.parse(sample);
    expect(parsed).not.toBeNull();
    expect(parsed?.puzzleNumber).toBe(1156);
    expect(parsed?.puzzleDate).toBe("2026-11-18");
    expect(parsed?.notation).toBe("3:UR/DY/G");
    expect(parsed?.grid).toEqual(["⬆️🟥", "⬇️🟨", "🟩"]);
  });

  it("parses a losing Costcodle Classic share with 6 tries and missing variation selectors", () => {
    const sample = `Costcodle Classic #1156 X/6
⬆🟥
⬆🟥
⬇🟨
⬆🟨
⬇🟨
⬆🟨`;

    const parsed = costcodleGame.parse(sample);
    expect(parsed).not.toBeNull();
    expect(parsed?.puzzleNumber).toBe(1156);
    expect(parsed?.puzzleDate).toBe("2026-11-18");
    expect(parsed?.won).toBe(false);
    expect(parsed?.score).toBe(7);
    expect(parsed?.summaryLabel).toBe("X/6");
    expect(parsed?.metadata).toEqual({ attempts: 6 });
    expect(parsed?.notation).toBe("X:UR/UR/DY/UY/DY/UY");
    expect(parsed?.grid).toHaveLength(6);
  });

  it("rejects Costcodle Checkout, unrelated text, or malformed notations", () => {
    expect(
      costcodleGame.parse("Costcodle Checkout #12\nI nailed today's cart!"),
    ).toBeNull();
    expect(costcodleGame.parse("Wordle 1,245 3/6\n\n🟩🟩🟩🟩🟩")).toBeNull();
    expect(costcodleGame.parse("Costcodle Classic #1156 3/6")).toBeNull();
    expect(costcodleGame.decodeNotation("3:ZZ")).toBeNull();
    expect(costcodleGame.decodeNotation("3:UR/DY/G", 2)).toBeNull();
  });
});
