import { describe, expect, it } from "vitest";
import { wordleGame } from "./index.js";

describe("wordleGame parser", () => {
  it("parses a standard winning Wordle share", () => {
    const sample = `Wordle 1,245 3/6

⬛🟨⬛⬛⬛
🟩🟩⬛🟨⬛
🟩🟩🟩🟩🟩`;

    const parsed = wordleGame.parse(sample);
    expect(parsed).not.toBeNull();
    expect(parsed?.gameSlug).toBe("wordle");
    expect(parsed?.puzzleNumber).toBe(1245);
    expect(parsed?.score).toBe(3);
    expect(parsed?.won).toBe(true);
    expect(parsed?.summaryLabel).toBe("3/6");
    expect(parsed?.metadata).toEqual({ hardMode: false });
    expect(parsed?.grid).toHaveLength(3);
  });

  it("parses a hard mode loss", () => {
    const sample = `Wordle 987 X/6*

⬜⬜🟨⬜⬜
🟩⬜⬜⬜⬜
🟩🟩⬜⬜⬜
🟩🟩🟩⬜⬜
🟩🟩🟩🟩⬜
🟩🟩🟩🟩⬜`;

    const parsed = wordleGame.parse(sample);
    expect(parsed).not.toBeNull();
    expect(parsed?.puzzleNumber).toBe(987);
    expect(parsed?.won).toBe(false);
    expect(parsed?.score).toBe(7);
    expect(parsed?.summaryLabel).toBe("X/6*");
    expect(parsed?.metadata).toEqual({ hardMode: true });
  });

  it("parses a Discord shortcode Wordle share and canonicalizes emojis", () => {
    const sample = `Wordle 2015 4/6

:white_large_square::white_large_square::white_large_square::white_large_square::white_large_square:
:green_square::white_large_square::white_large_square::yellow_square::green_square:
:green_square::yellow_square::white_large_square::white_large_square::green_square:
:green_square::green_square::green_square::green_square::green_square:`;

    const parsed = wordleGame.parse(sample);
    expect(parsed).not.toBeNull();
    expect(parsed?.gameSlug).toBe("wordle");
    expect(parsed?.puzzleNumber).toBe(2015);
    expect(parsed?.score).toBe(4);
    expect(parsed?.won).toBe(true);
    expect(parsed?.summaryLabel).toBe("4/6");
    expect(parsed?.metadata).toEqual({ hardMode: false });
    expect(parsed?.grid).toEqual([
      "⬜⬜⬜⬜⬜",
      "🟩⬜⬜🟨🟩",
      "🟩🟨⬜⬜🟩",
      "🟩🟩🟩🟩🟩",
    ]);
    expect(parsed?.notation).toBe("4:WWWWW/GWWYG/GYWWG/GGGGG");
    expect(wordleGame.decodeNotation(parsed!.notation)).toEqual({
      summaryLabel: "4/6",
      grid: parsed?.grid,
      metadata: { hardMode: false },
    });
  });

  it("parses Discord dark mode and case-insensitive shortcode rows", () => {
    const sample = `Wordle 2,015 3/6*

:black_large_square::YELLOW_SQUARE::black_large_square::black_large_square::black_large_square:
:Green_Square::black_large_square::yellow_square::black_large_square::black_large_square:
:green_square::green_square::green_square::green_square::green_square:`;

    const parsed = wordleGame.parse(sample);
    expect(parsed).not.toBeNull();
    expect(parsed?.puzzleNumber).toBe(2015);
    expect(parsed?.score).toBe(3);
    expect(parsed?.summaryLabel).toBe("3/6*");
    expect(parsed?.metadata).toEqual({ hardMode: true });
    expect(parsed?.grid).toEqual([
      "⬛🟨⬛⬛⬛",
      "🟩⬛🟨⬛⬛",
      "🟩🟩🟩🟩🟩",
    ]);
    expect(parsed?.notation).toBe("3*:BYBBB/GBYBB/GGGGG");
  });

  it("parses high-contrast Wordle shares (Unicode and Discord shortcodes)", () => {
    const unicodeSample = `Wordle 2,015 4/6

⬜⬜⬜⬜⬜
🟧⬜⬜🟦🟧
🟧🟦⬜⬜🟧
🟧🟧🟧🟧🟧`;

    const parsedUnicode = wordleGame.parse(unicodeSample);
    expect(parsedUnicode).not.toBeNull();
    expect(parsedUnicode?.puzzleNumber).toBe(2015);
    expect(parsedUnicode?.score).toBe(4);
    expect(parsedUnicode?.won).toBe(true);
    expect(parsedUnicode?.grid).toEqual([
      "⬜⬜⬜⬜⬜",
      "🟧⬜⬜🟦🟧",
      "🟧🟦⬜⬜🟧",
      "🟧🟧🟧🟧🟧",
    ]);
    expect(parsedUnicode?.notation).toBe("4:WWWWW/OWWUO/OUWWO/OOOOO");
    expect(wordleGame.decodeNotation(parsedUnicode!.notation)).toEqual({
      summaryLabel: "4/6",
      grid: parsedUnicode?.grid,
      metadata: { hardMode: false },
    });

    const discordSample = `Wordle 2015 4/6*

:black_large_square::blue_square::black_large_square::black_large_square::black_large_square:
:orange_square::black_large_square::blue_square::black_large_square::black_large_square:
:orange_square::orange_square::black_large_square::blue_square::black_large_square:
:orange_square::orange_square::orange_square::orange_square::orange_square:`;

    const parsedDiscord = wordleGame.parse(discordSample);
    expect(parsedDiscord).not.toBeNull();
    expect(parsedDiscord?.summaryLabel).toBe("4/6*");
    expect(parsedDiscord?.metadata).toEqual({ hardMode: true });
    expect(parsedDiscord?.grid).toEqual([
      "⬛🟦⬛⬛⬛",
      "🟧⬛🟦⬛⬛",
      "🟧🟧⬛🟦⬛",
      "🟧🟧🟧🟧🟧",
    ]);
    expect(parsedDiscord?.notation).toBe("4*:BUBBB/OBUBB/OOBUB/OOOOO");
    expect(wordleGame.decodeNotation(parsedDiscord!.notation)).toEqual({
      summaryLabel: "4/6*",
      grid: parsedDiscord?.grid,
      metadata: { hardMode: true },
    });
  });

  it("parses locale-formatted puzzle numbers, fullwidth/Arabic digits, and VS16 squares", () => {
    const grid = `⬜⬜⬜⬜⬜
🟩⬜⬜🟨🟩
🟩🟨⬜⬜🟩
🟩🟩🟩🟩🟩`;

    const headers = [
      "Wordle 2 015 4/6",
      "Wordle 2\u00a0015 4/6",
      "Wordle 2\u202f015 4/6",
      "Wordle 2.015 4/6",
      "Wordle 2'015 4/6",
      "Wordle 2’015 4/6",
      "Wordle #2015 4/6",
      "Ｗｏｒｄｌｅ ２０１５ ４/６",
      "Wordle ٢٠٢٥ 4/6",
    ];

    for (const header of headers) {
      const parsed = wordleGame.parse(`${header}\n\n${grid}`);
      expect(parsed, `failed for header: ${JSON.stringify(header)}`).not.toBeNull();
      expect(parsed?.puzzleNumber).toBe(header.includes("٢٠٢٥") ? 2025 : 2015);
      expect(parsed?.score).toBe(4);
      expect(parsed?.won).toBe(true);
      expect(parsed?.notation).toBe("4:WWWWW/GWWYG/GYWWG/GGGGG");
    }

    const vs16Grid = [
      "\u2B1C\uFE0F\u2B1C\uFE0F\u2B1C\uFE0F\u2B1C\uFE0F\u2B1C\uFE0F",
      "🟩\u2B1B\uFE0F\u2B1B\uFE0F🟨🟩",
      "🟩🟨\u2B1B\uFE0F\u2B1B\uFE0F🟩",
      "🟩🟩🟩🟩🟩",
    ].join("\n");
    const parsedVs16 = wordleGame.parse(`Wordle 2 015 4/6\n\n${vs16Grid}`);
    expect(parsedVs16).not.toBeNull();
    expect(parsedVs16?.puzzleNumber).toBe(2015);
    expect(parsedVs16?.grid).toEqual([
      "⬜⬜⬜⬜⬜",
      "🟩⬛⬛🟨🟩",
      "🟩🟨⬛⬛🟩",
      "🟩🟩🟩🟩🟩",
    ]);
  });

  it("returns null for unrelated text", () => {
    expect(wordleGame.parse("Connections\nPuzzle #500\n🟨🟨🟨🟨")).toBeNull();
  });
});
