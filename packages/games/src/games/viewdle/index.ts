import { normalizeShareText,
  stripEmojiVariationSelectors,
} from "../../normalize.js";
import type {
  DecodedScore,
  GameDefinition,
  NotationEncodeInput,
  ParsedScore,
} from "../../types.js";

const HEADER_RE = /^Viewdle\s+(\d{1,2}\/\d{1,2}\/\d{4}|\d{4}-\d{2}-\d{2})\s*$/im;
const SCORE_RE = /^([1-6X])\/6\s+\(Clues:\s*(\d+)\)\s*$/im;
const ROW_RE = /^((?:🟩|🟥|🟧|🟨|⬜)+)\s*$/mu;
const NOTATION_RE = /^vw([1-6X])c(\d{1,2}):([GROYW]+)$/;

const EMOJI_TO_ASCII: Record<string, string> = {
  "🟩": "G", "🟥": "R", "🟧": "O", "🟨": "Y", "⬜": "W",
};
const ASCII_TO_EMOJI: Record<string, string> = {
  G: "🟩", R: "🟥", O: "🟧", Y: "🟨", W: "⬜",
};

function parseViewdleDate(raw: string): string | null {
  if (/^\d{4}-\d{2}-\d{2}$/.test(raw)) return raw;
  const parts = raw.split("/").map(Number);
  if (parts.length !== 3) return null;
  const [a, b, year] = parts;
  if (!a || !b || !year) return null;
  // Assume US M/D/YYYY unless first component > 12 (then D/M/YYYY)
  const month = a > 12 ? b : a;
  const day = a > 12 ? a : b;
  if (month < 1 || month > 12 || day < 1 || day > 31) return null;
  return `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

export function formatViewdleUsDate(isoDate: string): string {
  const [y, m, d] = isoDate.split("-").map(Number);
  if (!y || !m || !d) return isoDate;
  return `${m}/${d}/${y}`;
}

export const viewdleGame: GameDefinition = {
  slug: "viewdle",
  name: "Viewdle",
  url: "https://viewdle.org/",
  accentColor: "#059669",
  icon: "🌄",
  description:
    "Guess the hidden country from a daily scenic view in six tries using distance clues and optional hints.",
  direction: "lower_better",
  maxScore: 6,
  epochDate: "2025-01-01",
  notationVersion: 1,
  encodeNotation(parsed: NotationEncodeInput): string {
    const ascii = [...(parsed.grid[0] ?? "")].map((ch) => EMOJI_TO_ASCII[ch] ?? "").join("");
    if (!ascii) return "";
    const clues = Math.max(0, Math.min(99, Math.round(Number(parsed.metadata?.clues ?? 0))));
    const tag = parsed.won ? String(Math.max(1, Math.min(6, Math.round(parsed.score)))) : "X";
    return `vw${tag}c${clues}:${ascii}`;
  },
  decodeNotation(notation: string, version = 1): DecodedScore | null {
    if (version !== 1) return null;
    const m = notation.match(NOTATION_RE);
    if (!m) return null;
    const won = m[1] !== "X";
    const clues = Number.parseInt(m[2]!, 10);
    const ascii = m[3]!;
    const emoji = [...ascii].map((c) => ASCII_TO_EMOJI[c] ?? "").join("");
    const attempts = won ? Number.parseInt(m[1]!, 10) : 7;
    return {
      summaryLabel: won ? `${attempts}/6 (${clues} ${clues === 1 ? "clue" : "clues"})` : `X/6 (${clues} ${clues === 1 ? "clue" : "clues"})`,
      grid: [emoji],
      metadata: { attempts, clues },
    };
  },
  parse(rawText: string): ParsedScore | null {
    const text = normalizeShareText(rawText);
    const hm = text.match(HEADER_RE);
    const sm = text.match(SCORE_RE);
    const rm = stripEmojiVariationSelectors(text).match(ROW_RE);
    if (!hm || !sm || !rm) return null;

    const puzzleDate = parseViewdleDate(hm[1]!);
    if (!puzzleDate) return null;
    const row = rm[1]!;
    const ascii = [...row].map((ch) => EMOJI_TO_ASCII[ch] ?? "").join("");
    if (!ascii) return null;
    const clues = Number.parseInt(sm[2]!, 10);
    const won = sm[1] !== "X" && ascii.includes("G");
    const attempts = won ? Number.parseInt(sm[1]!, 10) : 7;
    const label = won
      ? `${attempts}/6 (${clues} ${clues === 1 ? "clue" : "clues"})`
      : `X/6 (${clues} ${clues === 1 ? "clue" : "clues"})`;

    const base: NotationEncodeInput = {
      gameSlug: "viewdle",
      puzzleNumber: Number.parseInt(puzzleDate.replace(/-/g, ""), 10),
      puzzleDate,
      score: attempts,
      maxScore: 6,
      won,
      summaryLabel: label,
      grid: [row],
      metadata: { attempts, clues },
    };
    const notation = this.encodeNotation(base);
    if (!NOTATION_RE.test(notation)) return null;
    return { ...base, notation, notationVersion: 1 };
  },
};
