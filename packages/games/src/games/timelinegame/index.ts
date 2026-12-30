import { normalizeShareText } from "../../normalize.js";
import type {
  DecodedScore,
  GameDefinition,
  NotationEncodeInput,
  ParsedScore,
} from "../../types.js";

const HEADER_RE = /^(?:⌛\s*)?TimeLine\s+Game\s+-\s+(\d{1,2}\/\d{1,2}\/\d{4}|\d{4}-\d{2}-\d{2})\s*$/imu;
const ROW_RE = /^((?:🟩|🟥)+)(?:\s+([🎯⚡💪🎓]+))?\s*$/u;
const NOTATION_RE = /^tl(\d{1,2}):([GR]+)$/;

function parseDate(raw: string): string | null {
  if (/^\d{4}-\d{2}-\d{2}$/.test(raw)) return raw;
  const parts = raw.split("/").map(Number);
  if (parts.length !== 3) return null;
  const [a, b, year] = parts;
  if (!a || !b || !year) return null;
  const month = a > 12 ? b : a;
  const day = a > 12 ? a : b;
  if (month < 1 || month > 12 || day < 1 || day > 31) return null;
  return `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

export function formatTimeLineUsDate(isoDate: string): string {
  const [y, m, d] = isoDate.split("-").map(Number);
  if (!y || !m || !d) return isoDate;
  return `${m}/${d}/${y}`;
}

export const timelinegameGame: GameDefinition = {
  slug: "timelinegame",
  name: "TimeLine Game",
  url: "https://www.playtimelines.com/",
  accentColor: "#2c3e50",
  icon: "⌛",
  description:
    "Arrange daily historical events in chronological order to earn green squares and bonus achievement badges.",
  direction: "higher_better",
  maxScore: 5,
  epochDate: "2024-01-01",
  notationVersion: 1,
  encodeNotation(parsed: NotationEncodeInput): string {
    const ascii = [...(parsed.grid[0] ?? "")]
      .map((ch) => (ch === "🟩" ? "G" : ch === "🟥" ? "R" : ""))
      .join("");
    if (!ascii) return "";
    const correct = [...ascii].filter((c) => c === "G").length;
    return `tl${correct}:${ascii}`;
  },
  decodeNotation(notation: string, version = 1): DecodedScore | null {
    if (version !== 1) return null;
    const m = notation.match(NOTATION_RE);
    if (!m) return null;
    const correct = Number.parseInt(m[1]!, 10);
    const ascii = m[2]!;
    const emoji = [...ascii].map((c) => (c === "G" ? "🟩" : "🟥")).join("");
    return {
      summaryLabel: `${correct}/${ascii.length}`,
      grid: [emoji],
      metadata: { correct, total: ascii.length },
    };
  },
  parse(rawText: string): ParsedScore | null {
    const text = normalizeShareText(rawText);
    const hm = text.match(HEADER_RE);
    if (!hm) return null;
    const puzzleDate = parseDate(hm[1]!);
    if (!puzzleDate) return null;

    const lines = text.split("\n").map((l) => l.trim()).filter(Boolean);
    const rowLine = lines.find((l) => ROW_RE.test(l));
    if (!rowLine) return null;
    const rm = rowLine.match(ROW_RE)!;
    const row = rm[1]!;
    const ascii = [...row].map((ch) => (ch === "🟩" ? "G" : "R")).join("");
    const correct = [...ascii].filter((c) => c === "G").length;

    const base: NotationEncodeInput = {
      gameSlug: "timelinegame",
      puzzleNumber: Number.parseInt(puzzleDate.replace(/-/g, ""), 10),
      puzzleDate,
      score: correct,
      maxScore: ascii.length,
      won: correct === ascii.length,
      summaryLabel: `${correct}/${ascii.length}`,
      grid: [row],
      metadata: { correct, total: ascii.length },
    };
    const notation = this.encodeNotation(base);
    if (!NOTATION_RE.test(notation)) return null;
    return { ...base, notation, notationVersion: 1 };
  },
};
