import { describe, expect, it } from "vitest";
import { formatNativeShareText } from "../../nativeShare.js";
import { footballbingoGame } from "./index.js";

describe("footballbingoGame parser", () => {
  it("parses Football Bingo win with BINGO count and efficiency", () => {
    const sample = `#FootballBingo 1 203 16/16

BINGO in 24
Efficiency: 67%

🟩🟩🟨🟩
🟩🟩🟩🟩
🟩🟨🟩🟩
🟩🟩🟩🟩

#PlayFootballGames

https://playfootball.games/football-bingo/daily/`;

    const p = footballbingoGame.parse(sample);
    expect(p).not.toBeNull();
    expect(p?.puzzleNumber).toBe(1203);
    expect(p?.puzzleDate).toBe("2026-12-26");
    expect(p?.score).toBe(16);
    expect(p?.won).toBe(true);
    expect(p?.notation).toBe("fbg16b24e67:GGYG/GGGG/GYGG/GGGG");
    expect(footballbingoGame.parse(formatNativeShareText(p!))?.notation).toBe(p?.notation);
  });
});
