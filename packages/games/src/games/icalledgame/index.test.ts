import { describe, expect, it } from "vitest";
import { icalledgameGame } from "./index.js";

describe("icalledgameGame", () => {
  it("parses I Called Game share text and roundtrips notation", () => {
    const sample =
      "🔥🏀 I CALLED GAME 🏀 #1096\nScore: 750/1000\nTeams:🏠✅ vs ✈️❌\nYear: ✅\nGame Type: ❌\nCoaches: Skipped.\nPlayers: 🏠3/5 ✈️2/5\nLast Shot: ✅\n\nPercentile Rank: 84.20\n\n@hoopgrids / icalledgame.hoopgrids.com";
    const parsed = icalledgameGame.parse(sample);
    expect(parsed).not.toBeNull();
    expect(parsed?.puzzleNumber).toBe(1096);
    expect(parsed?.puzzleDate).toBe("2026-12-24");
    expect(parsed?.score).toBe(750);
    expect(parsed?.won).toBe(true);
    expect(parsed?.notation).toBe("icg750p8420:Y_N/Y/N/S/3-5_2-5/L~~Y");
    const decoded = icalledgameGame.decodeNotation(parsed!.notation, 1);
    expect(decoded?.summaryLabel).toBe("750/1000");
    expect(decoded?.grid).toEqual(parsed?.grid);
  });

  it("handles puzzle #1 epoch date and unique final question label", () => {
    const sample =
      "🔥🏀 I CALLED GAME 🏀 #1\nScore: 910/1000\nTeams:🏠❌✅ vs ✈️✅\nYear: ❌✅\nGame Type: ✅\nCoaches:🏠✅ vs ✈️✅\nPlayers: Skipped.\nGame Winner: ❌✅\n\nPercentile Rank: 95.50\n\n@hoopgrids / icalledgame.hoopgrids.com";
    const parsed = icalledgameGame.parse(sample);
    expect(parsed?.puzzleDate).toBe("2023-12-25");
    expect(parsed?.score).toBe(910);
    const decoded = icalledgameGame.decodeNotation(parsed!.notation, 1);
    expect(decoded?.grid).toContain("Game Winner: ❌✅");
  });
});
