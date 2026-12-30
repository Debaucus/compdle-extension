import { describe, expect, it } from "vitest";
import { tradleGame } from "./index.js";

describe("tradleGame parser", () => {
  it("parses a standard winning Tradle share for current puzzle date", () => {
    const sample = `#Tradle #1718 4/6
🟩🟩🟨⬜⬜⬅️
🟩🟩🟩⬜⬜↗️
🟩🟩🟩🟩⬜⬇️
🟩🟩🟩🟩🟩🎉
https://oec.world/en/tradle`;

    const parsed = tradleGame.parse(sample);
    expect(parsed).not.toBeNull();
    expect(parsed?.gameSlug).toBe("tradle");
    expect(parsed?.puzzleNumber).toBe(1718);
    expect(parsed?.puzzleDate).toBe("2026-11-18");
    expect(parsed?.score).toBe(4);
    expect(parsed?.maxScore).toBe(6);
    expect(parsed?.won).toBe(true);
    expect(parsed?.summaryLabel).toBe("4/6");
    expect(parsed?.metadata).toEqual({ attempts: 4 });
    expect(parsed?.notation).toBe("4:GGYWWA/GGGWWE/GGGGWD/GGGGGP");
    expect(parsed?.grid).toEqual([
      "🟩🟩🟨⬜⬜⬅️",
      "🟩🟩🟩⬜⬜↗️",
      "🟩🟩🟩🟩⬜⬇️",
      "🟩🟩🟩🟩🟩🎉",
    ]);

    const decoded = tradleGame.decodeNotation(parsed!.notation);
    expect(decoded).toEqual({
      summaryLabel: "4/6",
      grid: parsed?.grid,
      metadata: { attempts: 4 },
    });
  });

  it("parses a losing Tradle share", () => {
    const sample = `#Tradle #1718 X/6
⬜⬜⬜⬜⬜⬆️
🟨⬜⬜⬜⬜↗️
🟩🟨⬜⬜⬜➡️
🟩🟩⬜⬜⬜↘️
🟩🟩🟨⬜⬜⬇️
🟩🟩🟩🟩⬜↙️`;

    const parsed = tradleGame.parse(sample);
    expect(parsed).not.toBeNull();
    expect(parsed?.puzzleNumber).toBe(1718);
    expect(parsed?.won).toBe(false);
    expect(parsed?.score).toBe(7);
    expect(parsed?.summaryLabel).toBe("X/6");
    expect(parsed?.metadata).toEqual({ attempts: 6 });
    expect(parsed?.grid).toHaveLength(6);
  });

  it("returns null for unrelated text or malformed notations", () => {
    expect(
      tradleGame.parse("#Worldle #1762 (18.11.2026) 3/6 (100%)\n🟩🟩🟩🟩🟩🎉"),
    ).toBeNull();
    expect(tradleGame.parse("#Tradle #1718 4/6")).toBeNull();
    expect(tradleGame.decodeNotation("4:GGGGGG")).toBeNull();
    expect(tradleGame.decodeNotation("4:GGYWWA", 2)).toBeNull();
  });
});
