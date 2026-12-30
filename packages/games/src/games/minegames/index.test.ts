import { describe, expect, it } from "vitest";
import { formatNativeShareText } from "../../nativeShare.js";
import { minegamesGame } from "./index.js";

describe("minegamesGame parser", () => {
  it("parses win and loss Mine Games shares and round-trips notation", () => {
    const win = `#MineGames #50 😎\n\n🟩🟩🟩💣\n💣🟩🟩🟩\n🟩💣🟩🟩\n\n#PlayFootballGames\nhttps://playfootball.games/mine-games/`;
    const p = minegamesGame.parse(win);
    expect(p).not.toBeNull();
    expect(p?.puzzleNumber).toBe(50);
    expect(p?.puzzleDate).toBe("2026-12-26");
    expect(p?.won).toBe(true);
    expect(p?.score).toBe(9);
    expect(p?.notation).toBe("mgw:GGGB/BGGG/GBGG");
    expect(minegamesGame.parse(formatNativeShareText(p!))?.notation).toBe(p?.notation);

    const loss = `#MineGames #1\u00a0050 😵\n\n🟩💥😡\u2B1C\uFE0F\n💣🟩\u2B1C\uFE0F\u2B1C\uFE0F`;
    const pl = minegamesGame.parse(loss);
    expect(pl?.puzzleNumber).toBe(1050);
    expect(pl?.won).toBe(false);
    expect(pl?.score).toBe(2);
  });
});
