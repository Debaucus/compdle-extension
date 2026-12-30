import { normalizeShareText, parseDateFromText } from "../../normalize.js";
import type {
  DecodedScore,
  GameDefinition,
  NotationEncodeInput,
  ParseShareOptions,
  ParsedScore,
} from "../../types.js";

const HEADER_RE = /^(?:📈\s*)?Chartle\s+for\s+([^:\n]+?)(?::\s*(.+))?$/imu;
const WON_RE = /^Guessed\s+in\s+(\d{1,2})\s+(?:try|tries)\b/im;
const LOST_RE = /^Failed\s+to\s+guess\b/im;
const ROW_RE = /^((?:🟥|✅|🟩|⬜️?){3,10})\s*$/mu;
const NOTATION_RE = /^ch(\d{1,2}|X)\/(\d{1,2}):([RGW]{3,10})$/;

function tokenizeRow(raw: string): string {
  return [...raw.matchAll(/🟥|✅|🟩|⬜️?/gu)]
    .map((m) => (m[0] === "🟥" ? "R" : m[0] === "⬜" || m[0] === "⬜️" ? "W" : "G"))
    .join("");
}

function asciiToRow(ascii: string): string {
  return [...ascii]
    .map((ch) => (ch === "R" ? "🟥" : ch === "G" ? "✅" : "⬜"))
    .join("");
}

export const chartleGame: GameDefinition = {
  slug: "chartle",
  name: "Chartle",
  url: "https://chartle.cc/",
  accentColor: "#dc2626",
  icon: "📈",
  description:
    "Analyze today's mystery data chart and identify the country highlighted in red in up to 5 guesses.",
  direction: "lower_better",
  maxScore: 5,
  epochDate: "2025-09-18",
  notationVersion: 1,
  encodeNotation(parsed: NotationEncodeInput): string {
    const ascii = tokenizeRow(parsed.grid[0] ?? "");
    if (!ascii) return "";
    const maxLen = ascii.length;
    const tag = parsed.won ? String(Math.round(parsed.score)) : "X";
    return `ch${tag}/${maxLen}:${ascii}`;
  },
  decodeNotation(notation: string, version = 1): DecodedScore | null {
    if (version !== 1) return null;
    const m = notation.match(NOTATION_RE);
    if (!m) return null;
    const won = m[1] !== "X";
    const maxLen = Number.parseInt(m[2]!, 10);
    const guesses = won ? Number.parseInt(m[1]!, 10) : maxLen + 1;
    return {
      summaryLabel: won ? `${guesses}/${maxLen}` : `X/${maxLen}`,
      grid: [asciiToRow(m[3]!)],
      metadata: { won, guesses, maxLen },
    };
  },
  parse(rawText: string, options?: ParseShareOptions): ParsedScore | null {
    const text = normalizeShareText(rawText);
    const hm = text.match(HEADER_RE);
    const rm = text.match(ROW_RE);
    if (!hm || !rm) return null;
    const wonM = text.match(WON_RE);
    const lost = LOST_RE.test(text);
    if (!wonM && !lost) return null;

    const ascii = tokenizeRow(rm[1]!);
    if (ascii.length < 3 || ascii.length > 10) return null;
    const maxLen = ascii.length;
    const won = Boolean(wonM) && !lost;
    const guesses = won ? Number.parseInt(wonM![1]!, 10) : maxLen + 1;
    const puzzleDate =
      parseDateFromText(hm[1]!) ??
      parseDateFromText(text) ??
      options?.fallbackDate ??
      new Date().toISOString().slice(0, 10);
    const puzzleTitle = hm[2]?.trim() || undefined;

    const base: NotationEncodeInput = {
      gameSlug: "chartle",
      puzzleNumber: Number.parseInt(puzzleDate.replace(/-/g, ""), 10),
      puzzleDate,
      ...(puzzleTitle ? { puzzleTitle } : {}),
      score: guesses,
      maxScore: maxLen,
      won,
      summaryLabel: won ? `${guesses}/${maxLen}` : `X/${maxLen}`,
      grid: [asciiToRow(ascii)],
      metadata: { won, guesses, maxLen },
    };
    const notation = this.encodeNotation(base);
    if (!NOTATION_RE.test(notation)) return null;
    return { ...base, notation, notationVersion: 1 };
  },
};
