import { describe, expect, it } from "vitest";
import { getPuzzleNumberForDate } from "../../normalize.js";
import { compareGameScores } from "../../registry.js";
import { pokegridGame } from "./index.js";

describe("pokegridGame", () => {
  it("parses a perfect rarity share text with row/col emojis", () => {
    const sample = `PokeGrid #1117 - 9/9

PERFECT!
\u3000 🔥💧🌿
⚡🟩🟪🟦
❄️🟨🔮🟩
🌿🟩🟩🟩
Rarity: 142

Play at @PokegridGame pokegrid.net`;
    const parsed = pokegridGame.parse(sample);
    expect(parsed).not.toBeNull();
    expect(parsed?.gameSlug).toBe("pokegrid");
    expect(parsed?.puzzleNumber).toBe(1117);
    expect(parsed?.puzzleDate).toBe("2026-12-24");
    expect(parsed?.score).toBe(9);
    expect(parsed?.won).toBe(true);
    expect(parsed?.summaryLabel).toBe("9/9 (Rarity 142)");
    expect(parsed?.notation).toBe("pkg9r142:GPB/YUG/GGG");
  });

  it("parses a partial archive share text", () => {
    const sample = `PokeGrid #1 - 6/9
🗄️ (from the archives)

🟩⬜🟩
🟨🟩⬜
⬜🟦🟩
Rarity: 380

Play at @PokegridGame pokegrid.net`;
    const parsed = pokegridGame.parse(sample);
    expect(parsed).not.toBeNull();
    expect(parsed?.puzzleNumber).toBe(1);
    expect(parsed?.puzzleDate).toBe("2023-12-04");
    expect(parsed?.score).toBe(6);
    expect(parsed?.won).toBe(false);
    expect(parsed?.notation).toBe("pkg6r380a:GWG/YGW/WBG");
  });

  it("computes puzzle #1 on 2023-12-04 and tie-breaks by lower rarity", () => {
    expect(getPuzzleNumberForDate(pokegridGame.epochDate, "2023-12-04")).toBe(1);
    expect(
      compareGameScores(
        "pokegrid",
        { score: 9, won: true, notation: "pkg9r120:GGG/GGG/GGG" },
        { score: 9, won: true, notation: "pkg9r250:GGG/GGG/GGG" },
      ),
    ).toBeLessThan(0);
  });
});
