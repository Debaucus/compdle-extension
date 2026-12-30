import { normalizeShareText, resolveLocalizedMonthDay } from "../../normalize.js";
import type {
  DecodedScore,
  GameDefinition,
  NotationEncodeInput,
  ParseShareOptions,
  ParsedScore,
} from "../../types.js";

const SHORT_MONTHS = [
  "Jan", "Feb", "Mar", "Apr", "May", "Jun",
  "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
] as const;

const EMOJI_TO_ASCII: Record<string, string> = {
  "🟩": "G",
  "🟨": "Y",
  "🟥": "R",
};
const ASCII_TO_EMOJI: Record<string, string> = {
  G: "🟩",
  Y: "🟨",
  R: "🟥",
};

function resolveDayMonth(dayStr: string, monthAbbr: string, fallbackDate?: string): string | null {
  const idx = SHORT_MONTHS.findIndex((m) => m.toLowerCase() === monthAbbr.toLowerCase());
  const day = Number.parseInt(dayStr, 10);
  if (idx < 0 || !Number.isFinite(day) || day < 1 || day > 31) return null;
  const refIso = fallbackDate && /^\d{4}-\d{2}-\d{2}$/.test(fallbackDate)
    ? fallbackDate
    : new Date().toISOString().slice(0, 10);
  const [refY, refM, refD] = refIso.split("-").map(Number);
  if (!refY || !refM || !refD) return null;
  let year = refY;
  const candidateMonth = idx + 1;
  if (candidateMonth > refM || (candidateMonth === refM && day > refD)) year -= 1;
  return `${year}-${String(candidateMonth).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

export function formatNeighborleDayMon(isoDate: string): string {
  const [, m, d] = isoDate.split("-").map(Number);
  if (!m || !d) return isoDate;
  return `${d} ${SHORT_MONTHS[m - 1] ?? "Jan"}`;
}

// Header: 🌍 #Neighborle [Edition] [💪] · 18 Nov · France [🇫🇷]
const HEADER_RE =
  /^(?:[^\s#]+\s+)?#Neighborle(?:\s+(?:Brazil|France|Germany|Great\s+Britain|USA))?(\s+💪)?\s*·\s*(\d{1,2})\s+([\p{L}\p{M}]+)\.?\s*·\s*(.+?)\s*$/imu;
const VERDICT_RE = /^(Solved\s*🏆|Missed\s+it\s*❌)\s*$/imu;
const ROW_RE = /^((?:🟩|🟨|🟥)+)\s*$/mu;
const NOTATION_RE = /^nb([01])(h?):([GYR]+)$/;

function stripTrailingFlag(label: string): string {
  return label.replace(/\s*(?:[\u{1F1E6}-\u{1F1FF}]{2}|🏴[^\s]*)\s*$/u, "").trim();
}

function summarize(won: boolean, mistakes: number): string {
  if (!won) return "Missed it";
  return mistakes === 0
    ? "Perfect (0 mistakes)"
    : `${mistakes} ${mistakes === 1 ? "mistake" : "mistakes"}`;
}

export const neighborleGame: GameDefinition = {
  slug: "neighborle",
  name: "Neighborle",
  url: "https://neighborle.com/",
  accentColor: "#16a34a",
  icon: "🌍",
  description:
    "Identify every neighboring country or region on the daily map before running out of five lives: created by u/ritzymussel.",
  direction: "lower_better",
  maxScore: 5,
  epochDate: "2023-10-01",
  notationVersion: 1,
  encodeNotation(parsed: NotationEncodeInput): string {
    const ascii = [...(parsed.grid[0] ?? "")].map((ch) => EMOJI_TO_ASCII[ch] ?? "").join("");
    if (!ascii) return "";
    const hard = parsed.metadata?.hardMode === true ? "h" : "";
    return `nb${parsed.won ? "1" : "0"}${hard}:${ascii}`;
  },
  decodeNotation(notation: string, version = 1): DecodedScore | null {
    if (version !== 1) return null;
    const m = notation.match(NOTATION_RE);
    if (!m) return null;
    const won = m[1] === "1";
    const hardMode = m[2] === "h";
    const ascii = m[3]!;
    const mistakes = [...ascii].filter((c) => c === "R").length;
    const emoji = [...ascii].map((c) => ASCII_TO_EMOJI[c] ?? "").join("");
    return {
      summaryLabel: summarize(won, mistakes),
      grid: [emoji],
      metadata: { won, hardMode, mistakes },
    };
  },
  parse(rawText: string, options?: ParseShareOptions): ParsedScore | null {
    const text = normalizeShareText(rawText);
    const hm = text.match(HEADER_RE);
    const vm = text.match(VERDICT_RE);
    const rm = text.match(ROW_RE);
    if (!hm || !vm || !rm) return null;

    const hardMode = Boolean(hm[1]);
    const puzzleDate = resolveLocalizedMonthDay(hm[3]!, hm[2]!, options?.fallbackDate);
    if (!puzzleDate) return null;
    const country = stripTrailingFlag(hm[4]!);
    const won = /^solved/i.test(vm[1]!);
    const row = rm[1]!;
    const ascii = [...row].map((ch) => EMOJI_TO_ASCII[ch] ?? "").join("");
    if (!ascii) return null;
    const mistakes = [...ascii].filter((c) => c === "R").length;
    const score = won ? mistakes : 6;

    const base: NotationEncodeInput = {
      gameSlug: "neighborle",
      puzzleNumber: Number.parseInt(puzzleDate.replace(/-/g, ""), 10),
      puzzleDate,
      score,
      maxScore: 5,
      won,
      summaryLabel: summarize(won, mistakes),
      grid: [row],
      metadata: { won, hardMode, mistakes, country: country || undefined },
    };
    const notation = this.encodeNotation(base);
    if (!NOTATION_RE.test(notation)) return null;
    return { ...base, puzzleTitle: country || undefined, notation, notationVersion: 1 };
  },
};
