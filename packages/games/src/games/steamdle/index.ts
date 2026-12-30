import { normalizeShareText, parseDateFromText } from "../../normalize.js";
import type {
  DecodedScore,
  GameDefinition,
  NotationEncodeInput,
  ParsedScore,
} from "../../types.js";

const STEAMDLE_EPOCH = "2026-01-01";

const HEADER_RE =
  /^Steamdle\s*·\s*([A-Za-z]+\s+\d{1,2},?\s+\d{4})\s*·\s*([1-6X])\/([1-6])\s*$/im;
const ROW_RE = /^[🟥⬜🟩]{1,6}$/u;
const NOTATION_RE = /^stm([1-6X])m([1-6]):([RWG]{1,6})$/;

function rowToAscii(line: string): string {
  return [...line.replace(/\uFE0F/g, "")]
    .map((ch) => (ch === "🟩" ? "G" : ch === "⬜" ? "W" : "R"))
    .join("");
}

function asciiToRow(code: string): string {
  return [...code]
    .map((ch) => (ch === "G" ? "🟩" : ch === "W" ? "⬜" : "🟥"))
    .join("");
}

export const steamdleGame: GameDefinition = {
  slug: "steamdle",
  name: "Steamdle",
  url: "https://steamdle.com/",
  accentColor: "#1b2838",
  icon: "🎮",
  description:
    "Guess the daily Steam game from up to 6 real user reviews.",
  direction: "lower_better",
  maxScore: 6,
  epochDate: STEAMDLE_EPOCH,
  notationVersion: 1,
  encodeNotation(parsed: NotationEncodeInput): string {
    const ascii = rowToAscii(parsed.grid?.[0] ?? "");
    if (!ascii || ascii.length > 6) return "";
    const maxClues = Math.max(1, Math.min(6, Math.round(parsed.maxScore || 6)));
    const tag = parsed.won ? String(Math.round(parsed.score)) : "X";
    return `stm${tag}m${maxClues}:${ascii}`;
  },
  decodeNotation(notation: string, version = 1): DecodedScore | null {
    if (version !== 1) return null;
    const m = notation.match(NOTATION_RE);
    if (!m) return null;
    const won = m[1] !== "X";
    const maxClues = Number.parseInt(m[2]!, 10);
    return {
      summaryLabel: won ? `${m[1]}/${maxClues}` : `X/${maxClues}`,
      grid: [asciiToRow(m[3]!)],
      metadata: { won, maxClues },
    };
  },
  parse(rawText: string): ParsedScore | null {
    const text = normalizeShareText(rawText);
    const hm = text.match(HEADER_RE);
    if (!hm) return null;

    const shareDateMatch = text.match(/share_date=(\d{4}-\d{2}-\d{2})/i);
    const puzzleDate = shareDateMatch?.[1] ?? parseDateFromText(hm[1]!);
    if (!puzzleDate) return null;
    const puzzleNumber = Number.parseInt(puzzleDate.replace(/-/g, ""), 10);

    const won = hm[2]!.toUpperCase() !== "X";
    const maxClues = Number.parseInt(hm[3]!, 10);
    const lines = text.split("\n").map((l) => l.trim()).filter(Boolean);
    const rowLine = lines.find((l) => ROW_RE.test(l));
    if (!rowLine) return null;

    const ascii = rowToAscii(rowLine);
    const score = won ? Number.parseInt(hm[2]!, 10) : maxClues + 1;

    const base: NotationEncodeInput = {
      gameSlug: "steamdle",
      puzzleNumber,
      puzzleDate,
      score,
      maxScore: maxClues,
      won,
      summaryLabel: won ? `${score}/${maxClues}` : `X/${maxClues}`,
      grid: [asciiToRow(ascii)],
      metadata: { won, maxClues },
    };
    const notation = this.encodeNotation(base);
    if (!NOTATION_RE.test(notation)) return null;
    return { ...base, notation, notationVersion: 1 };
  },
};
