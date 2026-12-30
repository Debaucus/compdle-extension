import { normalizeShareText } from "../../normalize.js";
import type {
  DecodedScore,
  GameDefinition,
  NotationEncodeInput,
  ParsedScore,
} from "../../types.js";

const HEADER_RE = /^Marathondle\s+(\d{4}-\d{2}-\d{2})\s*$/im;
const SCORE_RE = /^([1-9]\d*|X)\/([1-9]\d*)\s*$/im;
const ROW_RE = /^(?:🟩|🟥){2,10}$/u;
const NOTATION_RE = /^mrd([1-9]\d*|X)m([1-9]\d*):([GR]{2,10}(?:\/[GR]{2,10})*)$/;

function rowToAscii(line: string): string {
  return [...line.replace(/\uFE0F/g, "")]
    .map((ch) => (ch === "🟩" ? "G" : ch === "🟥" ? "R" : ""))
    .join("");
}

function asciiToRow(code: string): string {
  return [...code].map((ch) => (ch === "G" ? "🟩" : "🟥")).join("");
}

export const marathondleGame: GameDefinition = {
  slug: "marathondle",
  name: "Marathondle",
  url: "https://marathondle.com/",
  accentColor: "#0ea5e9",
  icon: "🔫",
  description:
    "Identify the daily Marathon weapon from attribute clues in as few guesses as possible.",
  direction: "lower_better",
  maxScore: 6,
  epochDate: "2026-01-01",
  notationVersion: 1,
  encodeNotation(parsed: NotationEncodeInput): string {
    const rows = (parsed.grid ?? []).map(rowToAscii);
    if (rows.length === 0) return "";
    const maxG = Math.max(1, Math.round(parsed.maxScore || 6));
    const tag = parsed.won ? String(Math.round(parsed.score)) : "X";
    return `mrd${tag}m${maxG}:${rows.join("/")}`;
  },
  decodeNotation(notation: string, version = 1): DecodedScore | null {
    if (version !== 1) return null;
    const m = notation.match(NOTATION_RE);
    if (!m) return null;
    const won = m[1] !== "X";
    const maxGuesses = Number.parseInt(m[2]!, 10);
    const tries = won ? Number.parseInt(m[1]!, 10) : maxGuesses + 1;
    const rows = m[3]!.split("/");
    return {
      summaryLabel: won ? `${tries}/${maxGuesses}` : `X/${maxGuesses}`,
      grid: rows.map(asciiToRow),
      metadata: { won, maxGuesses },
    };
  },
  parse(rawText: string): ParsedScore | null {
    const text = normalizeShareText(rawText);
    const hm = text.match(HEADER_RE);
    const sm = text.match(SCORE_RE);
    if (!hm || !sm) return null;

    const puzzleDate = hm[1]!;
    const puzzleNumber = Number.parseInt(puzzleDate.replace(/-/g, ""), 10);
    const maxGuesses = Number.parseInt(sm[2]!, 10);
    const won = sm[1] !== "X";
    const rawRows = text
      .split("\n")
      .map((l) => l.trim())
      .filter((l) => ROW_RE.test(l));
    if (rawRows.length === 0) return null;

    const tries = won ? rawRows.length : maxGuesses + 1;
    const asciiRows = rawRows.map(rowToAscii);

    const base: NotationEncodeInput = {
      gameSlug: "marathondle",
      puzzleNumber,
      puzzleDate,
      score: tries,
      maxScore: maxGuesses,
      won,
      summaryLabel: won ? `${tries}/${maxGuesses}` : `X/${maxGuesses}`,
      grid: asciiRows.map(asciiToRow),
      metadata: { won, maxGuesses },
    };
    const notation = this.encodeNotation(base);
    if (!NOTATION_RE.test(notation)) return null;
    return { ...base, notation, notationVersion: 1 };
  },
};
