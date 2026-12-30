import { describe, expect, it } from "vitest";
import { formatNativeShareText } from "../../nativeShare.js";
import { worldleGame } from "./index.js";

describe("worldleGame parser", () => {
  it("parses a standard winning Worldle share for current puzzle date", () => {
    const sample = `#Worldle #1762 (18.11.2026) 3/6 (100%)
🟩🟩🟨⬜⬜⬅️
🟩🟩🟩🟩⬜↖️
🟩🟩🟩🟩🟩🎉
https://worldle.teuteuf.fr`;

    const parsed = worldleGame.parse(sample);
    expect(parsed).not.toBeNull();
    expect(parsed?.gameSlug).toBe("worldle");
    expect(parsed?.puzzleNumber).toBe(1762);
    expect(parsed?.puzzleDate).toBe("2026-11-18");
    expect(parsed?.score).toBe(3);
    expect(parsed?.maxScore).toBe(6);
    expect(parsed?.won).toBe(true);
    expect(parsed?.summaryLabel).toBe("3/6");
    expect(parsed?.metadata).toEqual({ percentage: 100 });
    expect(parsed?.notation).toBe("3p100:GGYWWA/GGGGWN/GGGGGP");
    expect(parsed?.grid).toEqual([
      "🟩🟩🟨⬜⬜⬅️",
      "🟩🟩🟩🟩⬜↖️",
      "🟩🟩🟩🟩🟩🎉",
    ]);

    const decoded = worldleGame.decodeNotation(parsed!.notation);
    expect(decoded).toEqual({
      summaryLabel: "3/6",
      grid: ["🟩🟩🟨⬜⬜⬅️", "🟩🟩🟩🟩⬜↖️", "🟩🟩🟩🟩🟩🎉"],
      metadata: { percentage: 100 },
    });
  });

  it("parses a losing Worldle share without date in header", () => {
    const sample = `#Worldle #1762 X/6 (92%)
⬜⬜⬜⬜⬜⬆️
🟨⬜⬜⬜⬜↗️
🟩🟨⬜⬜⬜➡️
🟩🟩⬜⬜⬜↘️
🟩🟩🟨⬜⬜⬇️
🟩🟩🟩🟩⬜↙️`;

    const parsed = worldleGame.parse(sample);
    expect(parsed).not.toBeNull();
    expect(parsed?.puzzleNumber).toBe(1762);
    expect(parsed?.puzzleDate).toBe("2026-11-18");
    expect(parsed?.won).toBe(false);
    expect(parsed?.score).toBe(7);
    expect(parsed?.summaryLabel).toBe("X/6");
    expect(parsed?.metadata).toEqual({ percentage: 92 });
    expect(parsed?.grid).toHaveLength(6);

    const decoded = worldleGame.decodeNotation(parsed!.notation);
    expect(decoded?.summaryLabel).toBe("X/6");
    expect(decoded?.metadata).toEqual({ percentage: 92 });
  });

  it("parses lifesaver shares (😛/6 + 🛟) and roundtrips notation & nativeShare", () => {
    const sample = `#Worldle #1762 (18.11.2026) 😛/6 (92%)
⬜⬜⬜⬜⬜⬆️
🟨⬜⬜⬜⬜↗️
🟩🟨⬜⬜⬜➡️
🟩🟩⬜⬜⬜↘️
🟩🟩🟨⬜⬜⬇️
🟩🟩🟩🟩⬜🛟
Kept my streak afloat!
https://worldle.teuteuf.fr/share`;

    const parsed = worldleGame.parse(sample);
    expect(parsed).not.toBeNull();
    expect(parsed?.puzzleNumber).toBe(1762);
    expect(parsed?.puzzleDate).toBe("2026-11-18");
    expect(parsed?.won).toBe(false);
    expect(parsed?.score).toBe(7);
    expect(parsed?.summaryLabel).toBe("😛/6");
    expect(parsed?.metadata).toEqual({ percentage: 92, lifesaver: true });
    expect(parsed?.notation).toBe(
      "Tp92:WWWWWU/YWWWWE/GYWWWR/GGWWWS/GGYWWD/GGGGWF",
    );
    expect(parsed?.grid[5]).toBe("🟩🟩🟩🟩⬜🛟");

    const decoded = worldleGame.decodeNotation(parsed!.notation);
    expect(decoded).toEqual({
      summaryLabel: "😛/6",
      grid: parsed!.grid,
      metadata: { percentage: 92, lifesaver: true },
    });

    const native = formatNativeShareText(parsed!);
    const reparsed = worldleGame.parse(native);
    expect(reparsed?.notation).toBe(parsed?.notation);
    expect(reparsed?.won).toBe(false);
  });

  it("parses shares with modifier emojis, streak line, and bonus rounds", () => {
    const sample = `#Worldle #1762 (18.11.2026) 4/6 (100%) 🙈 🌀
🔥 12 Current streak
🟩🟨⬜⬜⬜➡️
🟩🟩🟨⬜⬜↗️
🟩🟩🟩🟩⬜↖️
🟩🟩🟩🟩🟩🎉
🧭⭐🏛️🪙🗣️🏙️
https://worldle.teuteuf.fr/share`;

    const parsed = worldleGame.parse(sample);
    expect(parsed).not.toBeNull();
    expect(parsed?.won).toBe(true);
    expect(parsed?.score).toBe(4);
    expect(parsed?.metadata).toEqual({ percentage: 100 });
    expect(parsed?.grid).toHaveLength(4);
  });

  it("returns null for unrelated text or malformed notations", () => {
    expect(worldleGame.parse("Wordle 1,245 3/6\n\n🟩🟩🟩🟩🟩")).toBeNull();
    expect(worldleGame.parse("#Worldle #1762 (18.11.2026) 3/6 (100%)")).toBeNull();
    expect(worldleGame.decodeNotation("3p100:GGGGGG")).toBeNull();
    expect(worldleGame.decodeNotation("3p100:GGYWWA", 2)).toBeNull();
  });
});
