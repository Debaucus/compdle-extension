import { describe, expect, it } from "vitest";
import { wonderhopGame } from "./index.js";

describe("wonderhopGame", () => {
  it("parses single-mode Sky (most common answer) share text", () => {
    const sample = [
      "Wonderhop #80 · ☁️ Sky 560/700",
      "⭐🟩🟨🟩🟧🟥⭐",
      "🔥 5 · 🏆 12th/1,240",
      "Can you beat it? https://wonderhop.io/?defi=80C560&c=copie",
    ].join("\n");
    const parsed = wonderhopGame.parse(sample);
    expect(parsed).not.toBeNull();
    expect(parsed?.puzzleNumber).toBe(80);
    expect(parsed?.puzzleDate).toBe("2026-12-23");
    expect(parsed?.score).toBe(560);
    expect(parsed?.maxScore).toBe(700);
    expect(parsed?.won).toBe(true);
    expect(parsed?.notation).toBe("wh1:c560/700:SGYGORS");
    expect(
      wonderhopGame.decodeNotation(parsed!.notation, 1)?.summaryLabel,
    ).toBe("Sky 560/700");
  });

  it("parses full-day multi-mode share text including unplayed modes", () => {
    const sample = [
      "Wonderhop #1 · 1500/2800",
      "☁️ ⭐🟩🟨🟩🟧🟥⭐ 560",
      "🌊 🟩🟩🟨🟧🟥⬜🟩 490",
      "⏳ 🟩🟨🟩🟧🟥🟨🟩 450",
      "🔮 ⬜⬜⬜⬜⬜⬜⬜ 😢",
      "Can you beat it? https://wonderhop.io/?defi=1C560A490P450&c=copie",
    ].join("\n");
    const parsed = wonderhopGame.parse(sample);
    expect(parsed).not.toBeNull();
    expect(parsed?.puzzleDate).toBe("2026-10-05");
    expect(parsed?.score).toBe(1500);
    expect(parsed?.maxScore).toBe(2800);
    expect(parsed?.notation).toBe(
      "wh4:1500/2800:cSGYGORS:560/aGGYORWG:490/pGYGORYG:450/fWWWWWWW:0",
    );
    const decoded = wonderhopGame.decodeNotation(parsed!.notation, 1);
    expect(decoded?.grid.length).toBe(4);
    expect(decoded?.grid[3]).toBe("🔮 ⬜⬜⬜⬜⬜⬜⬜ 😢");
  });
});
