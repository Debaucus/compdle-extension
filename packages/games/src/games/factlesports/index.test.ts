import { describe, expect, it } from "vitest";
import { factlesportsGame } from "./index.js";

describe("factlesportsGame", () => {
  it("parses Factle Sports win share text", () => {
    const sample =
      "Factle Sports @FOS Dec 24, 2026\nTop 5 NFL passers in 2025\n✅🟨⬜⬜⬜\n✅✅✅✅✅\nhttps://frontofficesports.com/trivia/factle-sports/";
    const parsed = factlesportsGame.parse(sample);
    expect(parsed).not.toBeNull();
    expect(parsed?.puzzleDate).toBe("2026-12-24");
    expect(parsed?.puzzleNumber).toBe(20261224);
    expect(parsed?.score).toBe(2);
    expect(parsed?.won).toBe(true);
    expect(parsed?.notation).toBe("fsp2:GYWWW/GGGGG");
    const decoded = factlesportsGame.decodeNotation(parsed!.notation, 1);
    expect(decoded?.summaryLabel).toBe("2/5");
    expect(decoded?.grid).toEqual(["✅🟨⬜⬜⬜", "✅✅✅✅✅"]);
  });

  it("handles 5-guess loss", () => {
    const sample =
      "Factle Sports @FOS Nov 8, 2026\nTop 5 MLB home run leaders\n⬜⬜⬜⬜⬜\n🟨⬜⬜⬜⬜\n✅🟨⬜⬜⬜\n✅✅🟨⬜⬜\n✅✅✅⬜⬜\nhttps://frontofficesports.com/trivia/factle-sports/";
    const parsed = factlesportsGame.parse(sample);
    expect(parsed?.puzzleDate).toBe("2026-11-08");
    expect(parsed?.won).toBe(false);
    expect(parsed?.score).toBe(6);
    expect(parsed?.summaryLabel).toBe("X/5");
    expect(parsed?.notation).toBe("fspX:WWWWW/YWWWW/GYWWW/GGYWW/GGGWW");
  });
});
