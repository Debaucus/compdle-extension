import { describe, expect, it } from "vitest";
import { formatNativeShareText } from "../../nativeShare.js";
import { futbollistaGame } from "./index.js";

describe("futbollistaGame parser", () => {
  it("parses Futbol List a share including VS16 black squares", () => {
    const sample = `#FutbolLISTa 625 7/12\n\nPlayers to score a hat-trick in El Clasico\n\n🟩🟩🟩🟩🟩🟩🟩\u2B1B\uFE0F\u2B1B\uFE0F\u2B1B\uFE0F\n\n#PlayFootballGames\nhttps://playfootball.games/futbol-list-a`;
    const p = futbollistaGame.parse(sample);
    expect(p).not.toBeNull();
    expect(p?.puzzleNumber).toBe(625);
    expect(p?.puzzleDate).toBe("2026-12-26");
    expect(p?.score).toBe(7);
    expect(p?.maxScore).toBe(12);
    expect(p?.notation).toBe("fla7/12m3");
    expect(futbollistaGame.parse(formatNativeShareText(p!))?.notation).toBe(p?.notation);
  });
});
