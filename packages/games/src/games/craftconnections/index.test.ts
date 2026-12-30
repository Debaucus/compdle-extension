import { describe, expect, it } from "vitest";
import { craftconnectionsGame } from "./index.js";

describe("craftconnectionsGame", () => {
  it("parses CraftConnections win share text with timer", () => {
    const sample =
      "CraftConnections ⛏️\nPuzzle #414\n🟨🟨🟨🟨\n🟩🟩🟦🟩\n🟩🟩🟩🟩\n🟦🟦🟦🟦\n🟪🟪🟪🟪\n⏱️ 1:23\nhttps://craftconnections.net/";
    const parsed = craftconnectionsGame.parse(sample);
    expect(parsed).not.toBeNull();
    expect(parsed?.puzzleNumber).toBe(414);
    expect(parsed?.puzzleDate).toBe("2026-12-24");
    expect(parsed?.score).toBe(1);
    expect(parsed?.won).toBe(true);
    expect(parsed?.metadata.seconds).toBe(83);
    expect(parsed?.notation).toBe("ccnt83:YYYY/GGBG/GGGG/BBBB/PPPP");
    const decoded = craftconnectionsGame.decodeNotation(parsed!.notation, 1);
    expect(decoded?.summaryLabel).toBe("1 mistake");
    expect(decoded?.grid).toHaveLength(5);
  });

  it("handles perfect game without timer and puzzle #1 epoch date", () => {
    const perfect = craftconnectionsGame.parse(
      "CraftConnections ⛏️\nPuzzle #1\n🟨🟨🟨🟨\n🟩🟩🟩🟩\n🟦🟦🟦🟦\n🟪🟪🟪🟪\nhttps://craftconnections.net/",
    );
    expect(perfect?.puzzleDate).toBe("2025-11-06");
    expect(perfect?.score).toBe(0);
    expect(perfect?.summaryLabel).toBe("Perfect (0 mistakes)");
    expect(perfect?.notation).toBe("ccnYYYY/GGGG/BBBB/PPPP");
  });
});
