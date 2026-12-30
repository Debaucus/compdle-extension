import { describe, expect, it } from "vitest";
import { formatNativeShareText } from "../../nativeShare.js";
import { whoareyaGame } from "./index.js";

describe("whoareyaGame parser", () => {
  it("parses standard and high-contrast Who Are Ya shares", () => {
    const sample = `Big 4 Who Are Ya 128 3/8\n\n⬜🟩🟨⬜⬆️\n⬜🟩🟩🟩⬇️\n🟩🟩🟩🟩🟩\n\n#PlayFootballGames\nhttps://playfootball.games/who-are-ya/big-4/`;
    const p = whoareyaGame.parse(sample);
    expect(p).not.toBeNull();
    expect(p?.puzzleNumber).toBe(128);
    expect(p?.puzzleDate).toBe("2026-12-26");
    expect(p?.score).toBe(3);
    expect(p?.won).toBe(true);
    expect(p?.notation).toBe("way3:WGYWU/WGGGD/GGGGG");
    expect(whoareyaGame.parse(formatNativeShareText(p!))?.notation).toBe(p?.notation);

    const hc = `Who Are Ya 1 028 X/8*\n\n\u2B1C\uFE0F🟧🟨\u2B1C\uFE0F⬆️\n\u2B1C\uFE0F🟧🟧\u2B1C\uFE0F⬇️`;
    const ph = whoareyaGame.parse(hc);
    expect(ph?.puzzleNumber).toBe(1028);
    expect(ph?.won).toBe(false);
    expect(ph?.metadata).toEqual({ hardMode: true });
    expect(ph?.notation).toBe("wayX*:WOYWU/WOOWD");
  });
});
