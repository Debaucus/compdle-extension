import {
  getPuzzleDateFromEpoch,
  normalizeShareText,
  parseFormattedInt,
} from "../../normalize.js";
import type {
  DecodedScore,
  GameDefinition,
  NotationEncodeInput,
  ParsedScore,
} from "../../types.js";

// Verified live against https://histordle.com/popcultured/ on 2026-12-24 (#1680 -> #1 = 2022-05-20)
const POPCULTURED_EPOCH = "2022-05-19";

const HEADER_RE = /^#PopCultured\s+#((?:\d{1,3}(?:[,.'’ ]\d{3})+|\d+))(?:\s+(#gimmedirection))?\s*$/im;
const COLORS_RE = /^(?:🟩|🟨|🟧|🟥|🟫|⬛️|⬛){1,6}$/u;
const ARROWS_RE = /^(?:🔨|🔼|🔽|🌟){1,6}$/u;
const NOTATION_RE = /^pcl([1-6X])(d?):([GYORBK]{1,6})\/([HUDS]{1,6})$/;

const COLOR_TO_ASCII: Record<string, string> = {
  "🟩": "G",
  "🟨": "Y",
  "🟧": "O",
  "🟥": "R",
  "🟫": "B",
  "⬛": "K",
};

const ASCII_TO_COLOR: Record<string, string> = {
  G: "🟩",
  Y: "🟨",
  O: "🟧",
  R: "🟥",
  B: "🟫",
  K: "⬛",
};

const ARROW_TO_ASCII: Record<string, string> = {
  "🔨": "H",
  "🔼": "U",
  "🔽": "D",
  "🌟": "S",
};

const ASCII_TO_ARROW: Record<string, string> = {
  H: "🔨",
  U: "🔼",
  D: "🔽",
  S: "🌟",
};

function mapChars(s: string, table: Record<string, string>): string {
  return [...s.replace(/\uFE0F/g, "")].map((ch) => table[ch] ?? "").join("");
}

export const popculturedGame: GameDefinition = {
  slug: "popcultured",
  name: "PopCultured",
  url: "https://histordle.com/popcultured/",
  accentColor: "#b45309",
  icon: "🎬",
  description:
    "Guess the release year of a daily pop-culture artifact in up to six tries using color and arrow clues.",
  direction: "lower_better",
  maxScore: 6,
  epochDate: POPCULTURED_EPOCH,
  notationVersion: 1,
  encodeNotation(parsed: NotationEncodeInput): string {
    const colorsLine = parsed.grid?.[0] ?? "";
    const arrowsLine = parsed.grid?.[1] ?? "";
    const colors = mapChars(colorsLine, COLOR_TO_ASCII);
    const arrows = mapChars(arrowsLine, ARROW_TO_ASCII);
    if (!colors || !arrows || colors.length > 6 || arrows.length > 6) return "";
    const tag = parsed.won
      ? String(Math.max(1, Math.min(6, Math.round(parsed.score))))
      : "X";
    const hint = parsed.metadata?.gimmeDirection === true ? "d" : "";
    return `pcl${tag}${hint}:${colors}/${arrows}`;
  },
  decodeNotation(notation: string, version = 1): DecodedScore | null {
    if (version !== 1) return null;
    const m = notation.match(NOTATION_RE);
    if (!m) return null;
    const won = m[1] !== "X";
    const tries = won ? Number.parseInt(m[1]!, 10) : 7;
    const gimmeDirection = m[2] === "d";
    return {
      summaryLabel: won ? `${tries}/6` : "X/6",
      grid: [
        mapChars(m[3]!, ASCII_TO_COLOR),
        mapChars(m[4]!, ASCII_TO_ARROW),
      ],
      metadata: {
        won,
        ...(gimmeDirection ? { gimmeDirection: true } : {}),
      },
    };
  },
  parse(rawText: string): ParsedScore | null {
    const text = normalizeShareText(rawText);
    const hm = text.match(HEADER_RE);
    if (!hm) return null;

    const puzzleNumber = parseFormattedInt(hm[1]!);
    if (!Number.isFinite(puzzleNumber) || puzzleNumber < 1) return null;
    const gimmeDirection = Boolean(hm[2]);

    const lines = text
      .split("\n")
      .map((l) => l.trim())
      .filter(Boolean);
    const colorsLine = lines.find((l) => COLORS_RE.test(l));
    const arrowsLine = lines.find((l) => ARROWS_RE.test(l));
    if (!colorsLine || !arrowsLine) return null;

    const colors = mapChars(colorsLine, COLOR_TO_ASCII);
    const arrows = mapChars(arrowsLine, ARROW_TO_ASCII);
    if (!colors || !arrows) return null;

    const won = colors.endsWith("G");
    const tries = won ? colors.length : 7;

    const base: NotationEncodeInput = {
      gameSlug: "popcultured",
      puzzleNumber,
      puzzleDate: getPuzzleDateFromEpoch(POPCULTURED_EPOCH, puzzleNumber),
      score: tries,
      maxScore: 6,
      won,
      summaryLabel: won ? `${tries}/6` : "X/6",
      grid: [
        mapChars(colors, ASCII_TO_COLOR),
        mapChars(arrows, ASCII_TO_ARROW),
      ],
      metadata: {
        won,
        ...(gimmeDirection ? { gimmeDirection: true } : {}),
      },
    };
    const notation = this.encodeNotation(base);
    if (!NOTATION_RE.test(notation)) return null;
    return { ...base, notation, notationVersion: 1 };
  },
};
