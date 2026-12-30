import { describe, expect, it } from "vitest";
import { reheardlevgGame } from "./index.js";

describe("reheardlevgGame", () => {
  it("parses winning share text", () => {
    const sample =
      "ReHeardle videogames #1347\n\n🔉⬛🟨🟩⬜⬜⬜\n\n#ReHeardle #ReHeardleVideoGames @ReHeardle\n\nhttps://reheardle.com/videogames";
    const parsed = reheardlevgGame.parse(sample);
    expect(parsed).not.toBeNull();
    expect(parsed?.puzzleNumber).toBe(1347);
    expect(parsed?.puzzleDate).toBe("2026-12-24");
    expect(parsed?.won).toBe(true);
    expect(parsed?.score).toBe(3);
    expect(parsed?.notation).toBe("rhv3/6:BYGWWW");
    expect(
      reheardlevgGame.decodeNotation(parsed!.notation, 1)?.summaryLabel,
    ).toBe("3/6");
  });

  it("parses puzzle #1 and loss", () => {
    const loss = reheardlevgGame.parse(
      "ReHeardle videogames #1\n\n🔇⬛⬛🟥🟨🟥⬛\n\n#ReHeardle #ReHeardleVideoGames @ReHeardle\n\nhttps://reheardle.com/videogames",
    );
    expect(loss?.puzzleDate).toBe("2023-04-18");
    expect(loss?.won).toBe(false);
    expect(loss?.score).toBe(7);
    expect(loss?.notation).toBe("rhvX/6:BBRYRB");
  });
});
