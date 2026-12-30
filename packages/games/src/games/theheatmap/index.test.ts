import { describe, expect, it } from "vitest";
import { formatNativeShareText } from "../../nativeShare.js";
import { theheatmapGame } from "./index.js";

describe("theheatmapGame parser", () => {
  it("parses The Heatmap share including decimal commas and trailing zeros", () => {
    const sample = `#TheHeatmap 192\n\n⬜🟨🟧\n🟥🟫⬛\n\nScore: 1,240\nGuesses: 12\nBest Move: 280\nHeat Density: 1,50x\n\n#PlayFootballGames\nhttps://playfootball.games/the-heatmap/`;
    const p = theheatmapGame.parse(sample);
    expect(p).not.toBeNull();
    expect(p?.puzzleNumber).toBe(192);
    expect(p?.puzzleDate).toBe("2026-12-26");
    expect(p?.score).toBe(1240);
    expect(p?.metadata).toEqual({ score: 1240, guesses: 12, bestMove: 280, heatDensity: "1.50" });
    expect(p?.notation).toBe("thm1240g12b280d1.50:WYO/RNK");
    expect(theheatmapGame.parse(formatNativeShareText(p!))?.notation).toBe(p?.notation);
  });
});
