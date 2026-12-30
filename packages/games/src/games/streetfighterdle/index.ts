import { normalizeShareText } from "../../normalize.js";
import type {
  DecodedScore,
  GameDefinition,
  NotationEncodeInput,
  ParsedScore,
} from "../../types.js";

const STREETFIGHTERDLE_EPOCH = "2024-01-01";

const HEADER_RE =
  /^I\s+found\s+#StreetFighterdle\s+(\d{4}-\d{2}-\d{2}|\d{1,2}\/\d{1,2}\/\d{4})\s+in\s+(\d+)\/6\s*\((?:easy|medium|hard)\)/im;
const ROW_RE = /^[🟩🟥]{7}$/u;
const NOTATION_RE = /^sfd(\d+):([GR]{7}(?:\/[GR]{7})*)$/;

function rowToAscii(line: string): string {
  return [...line.replace(/\uFE0F/g, "")]
    .map((ch) => (ch === "🟩" ? "G" : "R"))
    .join("");
}

function asciiToRow(code: string): string {
  return [...code].map((ch) => (ch === "G" ? "🟩" : "🟥")).join("");
}

function normalizeDate(raw: string): string {
  if (/^\d{4}-\d{2}-\d{2}$/.test(raw)) return raw;
  const parts = raw.split("/").map((p) => Number.parseInt(p, 10));
  if (parts.length !== 3 || parts.some((n) => !Number.isFinite(n))) return raw;
  const [a, b, y] = parts as [number, number, number];
  const month = a > 12 ? b : a;
  const day = a > 12 ? a : b;
  return `${y}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

export const streetfighterdleGame: GameDefinition = {
  slug: "streetfighterdle",
  name: "Streetfighterdle",
  url: "https://www.streetfighterdle.net/",
  accentColor: "#9333ea",
  icon: "⚔️",
  description:
    "Guess the daily Street Fighter character using 7 attribute match clues.",
  direction: "lower_better",
  maxScore: 6,
  epochDate: STREETFIGHTERDLE_EPOCH,
  notationVersion: 1,
  encodeNotation(parsed: NotationEncodeInput): string {
    const asciiRows = (parsed.grid ?? []).map(rowToAscii);
    if (asciiRows.length === 0 || asciiRows.some((r) => r.length !== 7)) return "";
    const tries = Math.max(1, Math.round(parsed.score));
    return `sfd${tries}:${asciiRows.join("/")}`;
  },
  decodeNotation(notation: string, version = 1): DecodedScore | null {
    if (version !== 1) return null;
    const m = notation.match(NOTATION_RE);
    if (!m) return null;
    const tries = Number.parseInt(m[1]!, 10);
    const asciiRows = m[2]!.split("/");
    return {
      summaryLabel: `${tries}/6`,
      grid: asciiRows.map(asciiToRow),
      metadata: { won: true, tries },
    };
  },
  parse(rawText: string): ParsedScore | null {
    const text = normalizeShareText(rawText);
    const hm = text.match(HEADER_RE);
    if (!hm) return null;

    const puzzleDate = normalizeDate(hm[1]!);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(puzzleDate)) return null;
    const puzzleNumber = Number.parseInt(puzzleDate.replace(/-/g, ""), 10);
    const tries = Number.parseInt(hm[2]!, 10);
    if (!Number.isFinite(tries) || tries < 1) return null;

    const asciiRows = text
      .split("\n")
      .map((l) => l.trim())
      .filter((l) => ROW_RE.test(l))
      .map(rowToAscii);
    if (asciiRows.length === 0) return null;

    const base: NotationEncodeInput = {
      gameSlug: "streetfighterdle",
      puzzleNumber,
      puzzleDate,
      score: tries,
      maxScore: 6,
      won: true,
      summaryLabel: `${tries}/6`,
      grid: asciiRows.map(asciiToRow),
      metadata: { won: true, tries },
    };
    const notation = this.encodeNotation(base);
    if (!NOTATION_RE.test(notation)) return null;
    return { ...base, notation, notationVersion: 1 };
  },
};
