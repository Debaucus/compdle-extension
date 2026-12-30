import { describe, expect, it } from "vitest";
import { formatNativeShareText } from "../../nativeShare.js";
import { footytenaballGame } from "./index.js";

describe("footytenaballGame parser", () => {
  it("parses Classic and Tension mode Footy TenaBall shares", () => {
    const sample = `#FootyTenaBall 1 024 8/10

Top Premier League scorers

🟩🟩1️⃣🟩🟩
🟩🟩2️⃣🟩🟩
🟩🟩3️⃣🟩🟩
🟥🟥4️⃣🟥🟥
🟩🟩5️⃣🟩🟩
🟩🟩6️⃣🟩🟩
🟩🟩7️⃣🟩🟩
🟥🟥8️⃣🟥🟥
🟩🟩9️⃣🟩🟩
🟩🟩🔟🟩🟩
#PlayFootballGames
https://playfootball.games/football-tenable`;

    const p = footytenaballGame.parse(sample);
    expect(p).not.toBeNull();
    expect(p?.puzzleNumber).toBe(1024);
    expect(p?.puzzleDate).toBe("2026-12-26");
    expect(p?.score).toBe(8);
    expect(p?.notation).toBe("ftb8:GGGRGGGRGG");
    expect(footytenaballGame.parse(formatNativeShareText(p!))?.notation).toBe(p?.notation);

    const tension = sample.replace("#FootyTenaBall 1 024 8/10", "#FootyTenaBall 1.024 450pts 8/10");
    const pt = footytenaballGame.parse(tension);
    expect(pt?.metadata).toEqual({ found: 8, points: 450 });
    expect(pt?.notation).toBe("ftb8p450:GGGRGGGRGG");
  });
});
