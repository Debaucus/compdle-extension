import { describe, expect, it } from "vitest";
import { formatNativeShareText } from "../../nativeShare.js";
import { superdraftsoccerGame } from "./index.js";

describe("superdraftsoccerGame parser", () => {
  it("parses SuperDraft Soccer share with and without chemistry denominator", () => {
    const sample = `#SuperDraftSoccer Remix 1 352 485 💰\n\n#PlayFootballGames\n\nhttps://playfootball.games/superdraft-soccer`;
    const p = superdraftsoccerGame.parse(sample);
    expect(p).not.toBeNull();
    expect(p?.puzzleNumber).toBe(1352);
    expect(p?.puzzleDate).toBe("2026-12-26");
    expect(p?.score).toBe(485);
    expect(p?.notation).toBe("sds485:remix");
    expect(superdraftsoccerGame.parse(formatNativeShareText(p!))?.notation).toBe(p?.notation);

    const chem = `#SuperDraftSoccer Chemistry 1.352 95/100 🔷`;
    const pc = superdraftsoccerGame.parse(chem);
    expect(pc?.puzzleNumber).toBe(1352);
    expect(pc?.score).toBe(95);
    expect(pc?.maxScore).toBe(100);
    expect(pc?.notation).toBe("sds95/100:chemistry");
  });
});
