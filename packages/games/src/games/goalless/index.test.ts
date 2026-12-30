import { describe, expect, it } from "vitest";
import { formatNativeShareText } from "../../nativeShare.js";
import { goallessGame } from "./index.js";

describe("goallessGame parser", () => {
  it("parses authentic GoalLess share with stylized Unicode header", () => {
    const sample = `#𝗚𝗢𝗔𝗟𝙇𝙀𝙎𝙎 473

⬜⬜⬜🏆0️⃣1️⃣5️⃣⬜⬜⬜
🟪🟪🟪🟪🟪🟪🟪🟪🟪🟪 0
🟩🟩🟩🟩🟩🟩🟩🟩⬜⬜ 15
🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 ❌
Name clubs to win the Champions League

#PlayFootballGames

https://playfootball.games/goalless/`;

    const parsed = goallessGame.parse(sample);
    expect(parsed).not.toBeNull();
    expect(parsed?.puzzleNumber).toBe(473);
    expect(parsed?.puzzleDate).toBe("2026-12-26");
    expect(parsed?.score).toBe(15);
    expect(parsed?.notation).toBe("gls15:0,15,X");
    expect(goallessGame.decodeNotation(parsed!.notation)?.summaryLabel).toBe("15 pts");
    expect(goallessGame.parse(formatNativeShareText(parsed!))?.notation).toBe(parsed?.notation);
  });

  it("handles ASCII header, locale separators, and VS16 white squares", () => {
    const sample = `#GoalLess 1\u202f473\n\n\u2B1C\uFE0F\u2B1C\uFE0F\u2B1C\uFE0F0️⃣4️⃣0️⃣\u2B1C\uFE0F\u2B1C\uFE0F\u2B1C\uFE0F\n🟩🟩🟩🟩🟩🟩\u2B1C\uFE0F\u2B1C\uFE0F\u2B1C\uFE0F\u2B1C\uFE0F 40`;
    const parsed = goallessGame.parse(sample);
    expect(parsed?.puzzleNumber).toBe(1473);
    expect(parsed?.score).toBe(40);
  });
});
