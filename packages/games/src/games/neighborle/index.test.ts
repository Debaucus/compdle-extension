import { describe, expect, it } from "vitest";
import { neighborleGame } from "./index.js";

describe("neighborle parser", () => {
  it("parses winning Neighborle share text and roundtrips notation", () => {
    const sample =
      "🌍 #Neighborle · 18 Nov · France 🇫🇷\nSolved 🏆\n🟩🟩🟥🟩🟩🟩🟩\nhttps://neighborle.com/";
    const parsed = neighborleGame.parse(sample, { fallbackDate: "2026-12-23" });
    expect(parsed).not.toBeNull();
    expect(parsed?.puzzleDate).toBe("2026-11-18");
    expect(parsed?.puzzleTitle).toBe("France");
    expect(parsed?.won).toBe(true);
    expect(parsed?.score).toBe(1);
    expect(parsed?.notation).toBe("nb1:GGRGGGG");
    expect(neighborleGame.decodeNotation(parsed!.notation)?.grid).toEqual([
      "🟩🟩🟥🟩🟩🟩🟩",
    ]);
  });

  it("parses hard mode loss share text", () => {
    const sample =
      "🌍 #Neighborle 💪 · 18 Nov · Brazil 🇧🇷\nMissed it ❌\n🟩🟨🟥🟥🟥🟥🟥\nhttps://neighborle.com/";
    const parsed = neighborleGame.parse(sample, { fallbackDate: "2026-12-23" });
    expect(parsed).not.toBeNull();
    expect(parsed?.won).toBe(false);
    expect(parsed?.score).toBe(6);
    expect(parsed?.metadata?.hardMode).toBe(true);
    expect(parsed?.notation).toBe("nb0h:GYRRRRR");
  });
});
