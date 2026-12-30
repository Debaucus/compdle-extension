import { describe, expect, it } from "vitest";
import { formatNativeShareText } from "../../nativeShare.js";
import { doggleGame } from "./index.js";

const FULL_WIN = [
  "Do you know the breed of this dog?",
  "",
  "Play the dog guessing game at: https://doggle.app ",
  "",
  "DOGGLE #1486",
  "🔻",
  "🐶",
  "\u25AB\uFE0F",
  "\u25AB\uFE0F",
  "\u25AB\uFE0F",
].join("\n");

const FULL_LOSS = [
  "Do you know the breed of this dog?",
  "",
  "Play the dog guessing game at: https://doggle.app ",
  "",
  "DOGGLE #1486",
  "🔻",
  "🔻",
  "🔻",
  "🔻",
  "🔻",
].join("\n");

describe("doggleGame", () => {
  it("parses a full Single Breed win share with VS16 variation selectors", () => {
    const parsed = doggleGame.parse(FULL_WIN);
    expect(parsed).not.toBeNull();
    expect(parsed?.gameSlug).toBe("doggle");
    expect(parsed?.puzzleNumber).toBe(1486);
    expect(parsed?.puzzleDate).toBe("2026-12-30");
    expect(parsed?.score).toBe(2);
    expect(parsed?.maxScore).toBe(5);
    expect(parsed?.won).toBe(true);
    expect(parsed?.summaryLabel).toBe("2/5");
    expect(parsed?.notation).toBe("dgg2:RGEEE");
    expect(doggleGame.decodeNotation(parsed!.notation)).toEqual({
      summaryLabel: "2/5",
      grid: ["🔻", "🐶", "\u25AB\uFE0F", "\u25AB\uFE0F", "\u25AB\uFE0F"],
      metadata: { won: true, guesses: 2 },
    });
  });

  it("parses a loss/reveal share without VS16", () => {
    const parsed = doggleGame.parse(FULL_LOSS);
    expect(parsed).not.toBeNull();
    expect(parsed?.won).toBe(false);
    expect(parsed?.score).toBe(6);
    expect(parsed?.summaryLabel).toBe("X/5");
    expect(parsed?.notation).toBe("dggX:RRRRR");
  });

  it("handles bare shares without intro lines and without VS16 on unused squares", () => {
    const bare = "DOGGLE #1\n🐶\n\u25AB\n\u25AB\n\u25AB\n\u25AB";
    const parsed = doggleGame.parse(bare);
    expect(parsed).not.toBeNull();
    expect(parsed?.puzzleDate).toBe("2022-12-06");
    expect(parsed?.score).toBe(1);
    expect(parsed?.notation).toBe("dgg1:GEEEE");
  });

  it("parses locale thousands separators on puzzle numbers", () => {
    for (const num of ["1,486", "1 486", "1\u00a0486", "1\u202f486", "1.486", "1'486"]) {
      const parsed = doggleGame.parse(`DOGGLE #${num}\n🐶\n\u25AB\uFE0F\n\u25AB\uFE0F\n\u25AB\uFE0F\n\u25AB\uFE0F`);
      expect(parsed?.puzzleNumber).toBe(1486);
      expect(parsed?.puzzleDate).toBe("2026-12-30");
    }
  });

  it("rejects Mixed Breed shares, DOGDLE shares, and stats shares", () => {
    const mixed = "DOGGLE #1486\n2/2\n🐶  🔻\n\u25AB\uFE0F  🐶\n\u25AB\uFE0F  \u25AB\uFE0F\n\u25AB\uFE0F  \u25AB\uFE0F\n\u25AB\uFE0F  \u25AB\uFE0F";
    expect(doggleGame.parse(mixed)).toBeNull();
    expect(doggleGame.parse("DOGDLE #10\nWon in 2\n🟩🟩🟩🟩")).toBeNull();
    expect(
      doggleGame.parse(
        "My win rate on DOGGLE is 80%. Give the dog guessing game a go at https://doggle.app",
      ),
    ).toBeNull();
  });

  it("round-trips through nativeShare", () => {
    const parsed = doggleGame.parse(FULL_WIN)!;
    const shared = formatNativeShareText(parsed);
    expect(shared).toBe(FULL_WIN);
    expect(doggleGame.parse(shared)).toEqual(parsed);
  });
});
