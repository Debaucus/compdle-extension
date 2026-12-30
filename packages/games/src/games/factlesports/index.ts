import { normalizeShareText, parseLocalizedMonthNumber } from "../../normalize.js";
import type {
  DecodedScore,
  GameDefinition,
  NotationEncodeInput,
  ParsedScore,
} from "../../types.js";

const MONTHS: Record<string, string> = {
  jan: "01",
  feb: "02",
  mar: "03",
  apr: "04",
  may: "05",
  jun: "06",
  jul: "07",
  aug: "08",
  sep: "09",
  oct: "10",
  nov: "11",
  dec: "12",
};

const HEADER_RE =
  /^Factle\s+Sports\s+@FOS\s+([\p{L}\p{M}]+)\.?\s+(\d{1,2}),?\s+(\d{4})\s*$/imu;
const ROW_RE = /^(?:✅|🟨|⬜️|⬜){5}$/u;
const NOTATION_RE = /^fsp([1-5X]):([GYW]{5}(?:\/[GYW]{5}){0,4})$/;

function parseMonthDayYear(mon: string, day: string, year: string): string | null {
  const m = parseLocalizedMonthNumber(mon);
  if (!m) return null;
  const mm = String(m).padStart(2, "0");
  const dd = String(Number.parseInt(day, 10)).padStart(2, "0");
  return `${year}-${mm}-${dd}`;
}

function rowToAscii(line: string): string {
  return [...line.replace(/\uFE0F/g, "")]
    .map((ch) => (ch === "✅" ? "G" : ch === "🟨" ? "Y" : ch === "⬜" ? "W" : ""))
    .join("");
}

function asciiToRow(code: string): string {
  return [...code]
    .map((ch) => (ch === "G" ? "✅" : ch === "Y" ? "🟨" : "⬜"))
    .join("");
}

export const factlesportsGame: GameDefinition = {
  slug: "factlesports",
  name: "Factle Sports",
  url: "https://frontofficesports.com/trivia/factle-sports/",
  accentColor: "#0f766e",
  icon: "🏆",
  description:
    "Rank the top five answers to a daily sports trivia prompt in five guesses or fewer.",
  direction: "lower_better",
  maxScore: 5,
  epochDate: "2022-01-01",
  resetUtcHour: 4,
  notationVersion: 1,
  encodeNotation(parsed: NotationEncodeInput): string {
    const rows = (parsed.grid ?? []).map(rowToAscii);
    if (rows.length === 0 || rows.length > 5 || rows.some((r) => r.length !== 5))
      return "";
    const tag = parsed.won
      ? String(Math.max(1, Math.min(5, Math.round(parsed.score))))
      : "X";
    return `fsp${tag}:${rows.join("/")}`;
  },
  decodeNotation(notation: string, version = 1): DecodedScore | null {
    if (version !== 1) return null;
    const m = notation.match(NOTATION_RE);
    if (!m) return null;
    const won = m[1] !== "X";
    const guesses = won ? Number.parseInt(m[1]!, 10) : 6;
    const rows = m[2]!.split("/").map(asciiToRow);
    return {
      summaryLabel: won ? `${guesses}/5` : "X/5",
      grid: rows,
      metadata: { won },
    };
  },
  parse(rawText: string): ParsedScore | null {
    const text = normalizeShareText(rawText);
    const hm = text.match(HEADER_RE);
    if (!hm) return null;

    const puzzleDate = parseMonthDayYear(hm[1]!, hm[2]!, hm[3]!);
    if (!puzzleDate) return null;
    const puzzleNumber = Number.parseInt(puzzleDate.replace(/-/g, ""), 10);

    const rawRows = text
      .split("\n")
      .map((l) => l.trim())
      .filter((l) => ROW_RE.test(l));
    if (rawRows.length === 0 || rawRows.length > 5) return null;

    const asciiRows = rawRows.map(rowToAscii);
    const won = asciiRows[asciiRows.length - 1] === "GGGGG";
    const guesses = won ? asciiRows.length : 6;
    const grid = asciiRows.map(asciiToRow);

    const base: NotationEncodeInput = {
      gameSlug: "factlesports",
      puzzleNumber,
      puzzleDate,
      score: guesses,
      maxScore: 5,
      won,
      summaryLabel: won ? `${guesses}/5` : "X/5",
      grid,
      metadata: { won },
    };
    const notation = this.encodeNotation(base);
    if (!NOTATION_RE.test(notation)) return null;
    return { ...base, notation, notationVersion: 1 };
  },
};
