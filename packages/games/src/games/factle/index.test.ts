import { describe, expect, it } from "vitest";
import { factleGame } from "./index.js";

describe("factleGame", () => {
  it("parses Factle win share text", () => {
    const sample =
      "Factle @FOS Dec 24, 2026\nTop 5 most-visited cities in the world\n✅🟨⬜⬜⬜\n✅✅✅✅✅\nhttps://frontofficesports.com/trivia/factle/";
    const parsed = factleGame.parse(sample);
    expect(parsed).not.toBeNull();
    expect(parsed?.puzzleDate).toBe("2026-12-24");
    expect(parsed?.puzzleNumber).toBe(20261224);
    expect(parsed?.score).toBe(2);
    expect(parsed?.won).toBe(true);
    expect(parsed?.notation).toBe("fac2:GYWWW/GGGGG");
    const decoded = factleGame.decodeNotation(parsed!.notation, 1);
    expect(decoded?.summaryLabel).toBe("2/5");
    expect(decoded?.grid).toEqual(["✅🟨⬜⬜⬜", "✅✅✅✅✅"]);
  });

  it("handles 5-guess loss and ignores Factle Sports", () => {
    const loss = factleGame.parse(
      "Factle @FOS Nov 8, 2026\nTop 5 coffee consuming countries\n⬜⬜⬜⬜⬜\n🟨⬜⬜⬜⬜\n✅🟨⬜⬜⬜\n✅✅🟨⬜⬜\n✅✅✅⬜⬜\nhttps://frontofficesports.com/trivia/factle/",
    );
    expect(loss?.won).toBe(false);
    expect(loss?.score).toBe(6);
    expect(loss?.summaryLabel).toBe("X/5");
    expect(
      factleGame.parse(
        "Factle Sports @FOS Dec 24, 2026\nPrompt\n✅✅✅✅✅\nhttps://frontofficesports.com/trivia/factle-sports/",
      ),
    ).toBeNull();
  });
});
