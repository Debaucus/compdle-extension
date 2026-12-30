import { normalizeShareText } from "../../normalize.js";
import type {
  DecodedScore,
  GameDefinition,
  NotationEncodeInput,
  ParsedScore,
} from "../../types.js";

const HEADER_RE = /^Time\s+Machine\s*\((\d{4}-\d{2}-\d{2})\)\s*$/im;
const SCORE_RE = /^([1-6X])\/6(?:\s*✨)?\s*$/imu;
const ROW_RE = /^(?:🟩|🟥⬆️?|🟥⬇️?)$/u;
const NOTATION_RE = /^tmm([1-6X]):([CUD]{1,6})$/;

function rowToAscii(line: string): string {
  const clean = line.replace(/\uFE0F/g, "").trim();
  if (clean === "🟩") return "C";
  if (clean.includes("⬆")) return "U";
  if (clean.includes("⬇")) return "D";
  return "";
}

function asciiToRow(ch: string): string {
  if (ch === "C") return "🟩";
  if (ch === "U") return "🟥⬆️";
  return "🟥⬇️";
}

export const timemachineGame: GameDefinition = {
  slug: "timemachine",
  name: "Time Machine (MLB)",
  url: "https://boxscore.email/games/time-machine",
  accentColor: "#1d4ed8",
  icon: "⚾",
  description:
    "Guess the year of a real MLB box score in six tries using higher or lower clues.",
  direction: "lower_better",
  maxScore: 6,
  epochDate: "2026-01-01",
  notationVersion: 1,
  encodeNotation(parsed: NotationEncodeInput): string {
    const code = (parsed.grid ?? []).map(rowToAscii).join("");
    if (!code || code.length > 6) return "";
    const tag = parsed.won
      ? String(Math.max(1, Math.min(6, Math.round(parsed.score))))
      : "X";
    return `tmm${tag}:${code}`;
  },
  decodeNotation(notation: string, version = 1): DecodedScore | null {
    if (version !== 1) return null;
    const m = notation.match(NOTATION_RE);
    if (!m) return null;
    const won = m[1] !== "X";
    const tries = won ? Number.parseInt(m[1]!, 10) : 7;
    return {
      summaryLabel: won ? `${tries}/6` : "X/6",
      grid: [...m[2]!].map(asciiToRow),
      metadata: { won },
    };
  },
  parse(rawText: string): ParsedScore | null {
    const text = normalizeShareText(rawText);
    const hm = text.match(HEADER_RE);
    const sm = text.match(SCORE_RE);
    if (!hm || !sm) return null;

    const puzzleDate = hm[1]!;
    const puzzleNumber = Number.parseInt(puzzleDate.replace(/-/g, ""), 10);
    const rawRows = text
      .split("\n")
      .map((l) => l.trim())
      .filter((l) => ROW_RE.test(l));
    if (rawRows.length === 0 || rawRows.length > 6) return null;

    const code = rawRows.map(rowToAscii).join("");
    const won = sm[1] !== "X" && code.endsWith("C");
    const tries = won ? rawRows.length : 7;

    const base: NotationEncodeInput = {
      gameSlug: "timemachine",
      puzzleNumber,
      puzzleDate,
      score: tries,
      maxScore: 6,
      won,
      summaryLabel: won ? `${tries}/6` : "X/6",
      grid: [...code].map(asciiToRow),
      metadata: { won },
    };
    const notation = this.encodeNotation(base);
    if (!NOTATION_RE.test(notation)) return null;
    return { ...base, notation, notationVersion: 1 };
  },
};
