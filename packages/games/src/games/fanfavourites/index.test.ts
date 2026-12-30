import { describe, expect, it } from "vitest";
import { formatNativeShareText } from "../../nativeShare.js";
import { fanfavouritesGame } from "./index.js";

describe("fanfavouritesGame parser", () => {
  it("parses Fan Favourites share with locale-grouped puzzle numbers", () => {
    const sample = `#FANFAVOURITES 373 86\n\n👨🏻⬛👩🏼⬛👨🏽\n\nMost iconic World Cup final?\n\n#PlayFootballGames\nhttps://playfootball.games/fan-favourites/`;
    const p = fanfavouritesGame.parse(sample);
    expect(p).not.toBeNull();
    expect(p?.puzzleNumber).toBe(373);
    expect(p?.puzzleDate).toBe("2026-12-26");
    expect(p?.score).toBe(86);
    expect(p?.notation).toBe("ffv86");
    expect(fanfavouritesGame.parse(formatNativeShareText(p!))?.notation).toBe(p?.notation);
  });
});
