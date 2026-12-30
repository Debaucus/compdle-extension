import { describe, expect, it } from "vitest";
import { formatNativeShareText } from "../../nativeShare.js";
import { footballconnectionsGame } from "./index.js";

describe("footballconnectionsGame parser", () => {
  it("parses Football Connections shares with VS16 black squares", () => {
    const sample = `#FootballConnections 768\n\n🟩🟩🟩🟩\n🟦🟦🟦🟦\n🟪🟪🟪🟪\n\u2B1B\uFE0F\u2B1B\uFE0F\u2B1B\uFE0F\u2B1B\uFE0F\n\n#PlayFootballGames\nhttps://playfootball.games/football-connections/`;
    const p = footballconnectionsGame.parse(sample);
    expect(p).not.toBeNull();
    expect(p?.puzzleNumber).toBe(768);
    expect(p?.puzzleDate).toBe("2026-12-26");
    expect(p?.score).toBe(0);
    expect(p?.won).toBe(true);
    expect(p?.notation).toBe("fcnw:GGGG/BBBB/PPPP/KKKK");
    expect(footballconnectionsGame.parse(formatNativeShareText(p!))?.notation).toBe(p?.notation);
  });
});
