import { describe, expect, it } from "vitest";
import { formatNativeShareText } from "../../nativeShare.js";
import { footballwordleGame } from "./index.js";

describe("footballwordleGame parser", () => {
  it("parses standard and high-contrast Football Wordle shares", () => {
    const sample = `Football Wordle 1 437 3/6\n\n⚪🟡⚪⚪⚪\n🟢🟡⚪⚪⚪\n🟢🟢🟢🟢🟢\n\n#PlayFootballGames\nhttps://playfootball.games/football-wordle/`;
    const p = footballwordleGame.parse(sample);
    expect(p).not.toBeNull();
    expect(p?.puzzleNumber).toBe(1437);
    expect(p?.puzzleDate).toBe("2026-12-26");
    expect(p?.score).toBe(3);
    expect(p?.won).toBe(true);
    expect(p?.notation).toBe("fwd3:WYWWW/GYWWW/GGGGG");
    expect(footballwordleGame.parse(formatNativeShareText(p!))?.notation).toBe(p?.notation);

    const hc = `Football Wordle 1.437 X/6*\n\n⚪🔵⚪⚪⚪\n🟠🟠⚪🔵⚪`;
    const ph = footballwordleGame.parse(hc);
    expect(ph?.puzzleNumber).toBe(1437);
    expect(ph?.won).toBe(false);
    expect(ph?.notation).toBe("fwdX*:WBWWW/OOWBW");
  });
});
