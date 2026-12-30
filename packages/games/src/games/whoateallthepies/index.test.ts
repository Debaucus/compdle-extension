import { describe, expect, it } from "vitest";
import { formatNativeShareText } from "../../nativeShare.js";
import { whoateallthepiesGame } from "./index.js";

describe("whoateallthepiesGame parser", () => {
  it("parses standard and high-contrast Who Ate All the Pies shares", () => {
    const sample = `#WhoAteAllThePies 81 3/6\n\n⚫⬆️⬇️⚪↗️\n🟢⬆️⬇️⚪➡️\n🟢🟢🟢🟢🟢\n\n#PlayFootballGames\nhttps://playfootball.games/who-ate-all-the-pies/`;
    const p = whoateallthepiesGame.parse(sample);
    expect(p).not.toBeNull();
    expect(p?.puzzleNumber).toBe(81);
    expect(p?.puzzleDate).toBe("2026-12-26");
    expect(p?.score).toBe(3);
    expect(p?.notation).toBe("wap3:BUDWQ/GUDWR/GGGGG");
    expect(whoateallthepiesGame.parse(formatNativeShareText(p!))?.notation).toBe(p?.notation);
  });
});
