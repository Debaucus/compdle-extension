import { describe, expect, it } from "vitest";
import { missingxiGame } from "./index.js";

describe("missingxiGame parser", () => {
  it("parses Missing XI share with locale separator", () => {
    const sample = `#MissingXI 519 9/11 18

Premier League 2008/09 · Newcastle 2-2 Man City

🟩1️⃣🟩2️⃣🟩
🟩❓🟩3️⃣🟩
🟩🟩1️⃣🟩🟩
🟩❓🟩

#PlayFootballGames
https://playfootball.games/missing-11/global/`;

    const p = missingxiGame.parse(sample);
    expect(p).not.toBeNull();
    expect(p?.puzzleNumber).toBe(519);
    expect(p?.puzzleDate).toBe("2026-12-26");
    expect(p?.score).toBe(9);
    expect(p?.won).toBe(false);
    expect(p?.metadata).toEqual({ found: 9, guesses: 18 });
    expect(p?.notation).toBe("m119g18:G1G2G/G?G3G/GG1GG/G?G");

    const sep = missingxiGame.parse(sample.replace("519", "1.519"));
    expect(sep?.puzzleNumber).toBe(1519);
  });
});
