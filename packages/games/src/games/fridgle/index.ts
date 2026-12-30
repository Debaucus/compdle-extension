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

const FRIDGLE_DEBUG_RE = /\(debug\b/i;
const FRIDGLE_MICROBLOG_RE = /^[—–-]{1,2}\s*#fridgle\s+((?:\d{1,3}(?:[,.'’ ]\d{3})+|\d+))(.*)$/im;
const FRIDGLE_MARKDOWN_RE =
  /^[—–-]{1,2}\s*\[fridgle\s+((?:\d{1,3}(?:[,.'’ ]\d{3})+|\d+))\]\((https?:\/\/[^\s)]+)\)(.*)$/im;
const FRIDGLE_NOTATION_RE = /^fr1(h?)$/;

const FRIDGLE_EPOCH = "2026-08-14";

function extractPoemTitle(rawPreceding: string): string | null {
  const stripped = rawPreceding
    .trim()
    .replace(/^[“"]+/, "")
    .replace(/[”"]+$/, "")
    .trim();
  if (!stripped) return null;
  const firstLine = stripped
    .split("\n")
    .map((line) => line.trim())
    .find(Boolean);
  if (!firstLine) return null;
  return firstLine.slice(0, 80).trim();
}

export const fridgleGame: GameDefinition = {
  slug: "fridgle",
  name: "Fridgle",
  url: "https://fridgle.net/",
  accentColor: "#0ea5e9",
  icon: "🧲",
  description: "Craft a daily fridge-magnet poem from the day's word set.",
  direction: "win_loss",
  maxScore: 1,
  epochDate: FRIDGLE_EPOCH,
  notationVersion: 1,
  encodeNotation(parsed: NotationEncodeInput): string {
    const hard = parsed.metadata?.hard === true;
    return hard ? "fr1h" : "fr1";
  },
  decodeNotation(notation: string, version = 1): DecodedScore | null {
    if (version !== 1) return null;
    const match = notation.match(FRIDGLE_NOTATION_RE);
    if (!match) return null;

    const hard = match[1] === "h";
    return {
      summaryLabel: hard ? "Completed (hard)" : "Completed",
      grid: [hard ? "🧲 Poem completed (hard)" : "🧲 Poem completed"],
      metadata: hard ? { hard: true } : {},
    };
  },
  parse(rawText: string): ParsedScore | null {
    const text = normalizeShareText(rawText);
    if (FRIDGLE_DEBUG_RE.test(text)) return null;

    const mdMatch = text.match(FRIDGLE_MARKDOWN_RE);
    const microMatch = mdMatch ? null : text.match(FRIDGLE_MICROBLOG_RE);
    const attrMatch = mdMatch ?? microMatch;
    if (!attrMatch || attrMatch.index === undefined) return null;

    const puzzleNumber = parseFormattedInt(attrMatch[1]!);
    if (puzzleNumber <= 0) return null;

    const tag = (mdMatch ? mdMatch[3] : microMatch?.[2]) ?? "";
    const hard = /\bhard\b/i.test(tag);

    const poemTitle = extractPoemTitle(text.slice(0, attrMatch.index));
    if (!poemTitle) return null;

    const puzzleDate = getPuzzleDateFromEpoch(FRIDGLE_EPOCH, puzzleNumber);
    const metadata: Record<string, string | number | boolean> = hard
      ? { hard: true }
      : {};

    const base: NotationEncodeInput = {
      gameSlug: "fridgle",
      puzzleNumber,
      puzzleDate,
      score: 1,
      maxScore: 1,
      won: true,
      summaryLabel: hard ? "Completed (hard)" : "Completed",
      grid: [hard ? "🧲 Poem completed (hard)" : "🧲 Poem completed"],
      metadata,
    };

    const notation = this.encodeNotation(base);
    if (!FRIDGLE_NOTATION_RE.test(notation)) return null;

    return {
      ...base,
      puzzleTitle: poemTitle,
      notation,
      notationVersion: 1,
    };
  },
};
