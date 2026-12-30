import {
  getPuzzleDateFromEpoch,
  normalizeShareText,
  parseDateFromText,
  parseFormattedInt,
} from "../../normalize.js";
import type {
  DecodedScore,
  GameDefinition,
  NotationEncodeInput,
  ParsedScore,
} from "../../types.js";

const TWENTY_ONEDLE_HEADER_RE = /^21dle\s+#((?:\d{1,3}(?:[,.'’ ]\d{3})+|\d+))\b/im;
const TWENTY_ONEDLE_SCORE_RE =
  /^(\d{1,4})\s*\/\s*21(?:\s*(?:🏆|🤏|❌|✖️?|:[a-z0-9_+-]+:))?\s*$/im;
const TWENTY_ONEDLE_URL_DATE_RE =
  /https?:\/\/[^\s]*\/game\/(\d{4}-\d{2}-\d{2})\b/i;
const TWENTY_ONEDLE_NOTATION_RE =
  /^21d(\d{1,3})([wx])(?::(\d{1,3}(?:\/\d{1,3}){0,11}))?$/;

// #1 launched on 2026-12-14, so puzzle #0 epoch is 2026-12-13
const TWENTY_ONEDLE_EPOCH = "2026-12-13";

const SHORTCODE_DIGITS: Record<string, string> = {
  zero: "0",
  one: "1",
  two: "2",
  three: "3",
  four: "4",
  five: "5",
  six: "6",
  seven: "7",
  eight: "8",
  nine: "9",
  keycap_ten: "10",
};

const SHORTCODE_TOKEN_RE =
  /:(zero|one|two|three|four|five|six|seven|eight|nine|keycap_ten):/gi;
const KEYCAP_DIGIT_RE = /([0-9])\uFE0F?\u20E3/gu;

function formatKeycapNumber(value: number): string {
  return [...String(value)].map((digit) => `${digit}\uFE0F\u20E3`).join("");
}

function summarize21dle(total: number): string {
  if (total === 21) return "21/21 🏆";
  if (total < 21) return `${total}/21 🤏`;
  return `${total}/21 ❌`;
}

function parseCardsLine(line: string): number[] | null {
  const hasKeycap =
    /[0-9]\uFE0F?\u20E3/u.test(line) || SHORTCODE_TOKEN_RE.test(line);
  SHORTCODE_TOKEN_RE.lastIndex = 0;
  if (!hasKeycap) return null;

  const converted = line
    .replace(SHORTCODE_TOKEN_RE, (_, name: string) => {
      return SHORTCODE_DIGITS[name.toLowerCase()] ?? "";
    })
    .replace(KEYCAP_DIGIT_RE, "$1");

  const parts = converted.split("/").map((p) => p.trim());
  if (parts.length === 0 || parts.length > 12) return null;

  const cards: number[] = [];
  for (const part of parts) {
    if (!/^\d{1,3}$/.test(part)) return null;
    const n = Number.parseInt(part, 10);
    if (!Number.isFinite(n) || n < 0 || n > 999) return null;
    cards.push(n);
  }
  return cards;
}

function extractCardsFromMetadataOrGrid(parsed: NotationEncodeInput): number[] | null {
  const metaCards = parsed.metadata?.cards;
  if (Array.isArray(metaCards)) {
    if (metaCards.length > 12) return null;
    const cards: number[] = [];
    for (const raw of metaCards) {
      if (
        typeof raw !== "number" ||
        !Number.isInteger(raw) ||
        raw < 0 ||
        raw > 999
      ) {
        return null;
      }
      cards.push(raw);
    }
    return cards;
  }

  if (parsed.grid.length > 0 && parsed.grid[0]) {
    const fromGrid = parseCardsLine(parsed.grid[0]);
    if (fromGrid) return fromGrid;
  }
  return [];
}

export const twentyOnedleGame: GameDefinition = {
  slug: "21dle",
  name: "21dle",
  url: "https://21dle.com",
  accentColor: "#176f4b",
  icon: "🃏",
  description:
    "Build a hand of trivia cards that totals as close to 21 as possible without going bust.",
  direction: "higher_better",
  maxScore: 21,
  epochDate: TWENTY_ONEDLE_EPOCH,
  notationVersion: 1,
  encodeNotation(parsed: NotationEncodeInput): string {
    const rawTotal =
      typeof parsed.metadata?.total === "number"
        ? parsed.metadata.total
        : parsed.score;
    const total = Math.round(rawTotal);
    if (!Number.isFinite(rawTotal) || total < 0 || total > 999) return "";

    if (parsed.won && total > 21) return "";
    if (!parsed.won && total <= 21) return "";

    const cards = extractCardsFromMetadataOrGrid(parsed);
    if (cards === null) return "";

    const flag = parsed.won ? "w" : "x";
    return cards.length > 0
      ? `21d${total}${flag}:${cards.join("/")}`
      : `21d${total}${flag}`;
  },
  decodeNotation(notation: string, version = 1): DecodedScore | null {
    if (version !== 1) return null;
    const match = notation.match(TWENTY_ONEDLE_NOTATION_RE);
    if (!match) return null;

    const total = Number.parseInt(match[1]!, 10);
    const flag = match[2]!;
    if (!Number.isFinite(total) || total < 0 || total > 999) return null;
    if (flag === "w" && total > 21) return null;
    if (flag === "x" && total <= 21) return null;

    const cards = match[3]
      ? match[3].split("/").map((n) => Number.parseInt(n, 10))
      : [];
    if (cards.some((n) => !Number.isFinite(n) || n < 0 || n > 999)) {
      return null;
    }

    const grid =
      cards.length > 0 ? [cards.map(formatKeycapNumber).join("/")] : [];

    return {
      summaryLabel: summarize21dle(total),
      grid,
      metadata: {
        total,
        cards,
        bust: flag === "x",
        perfect: total === 21,
      },
    };
  },
  parse(rawText: string): ParsedScore | null {
    const text = normalizeShareText(rawText);
    const headerMatch = text.match(TWENTY_ONEDLE_HEADER_RE);
    if (!headerMatch) return null;

    const puzzleNumber = parseFormattedInt(headerMatch[1]!);
    if (!Number.isFinite(puzzleNumber) || puzzleNumber <= 0) return null;

    const scoreMatch = text.match(TWENTY_ONEDLE_SCORE_RE);
    if (!scoreMatch) return null;

    const total = Number.parseInt(scoreMatch[1]!, 10);
    if (!Number.isFinite(total) || total < 0 || total > 999) return null;

    const lines = text
      .split("\n")
      .map((line) => line.trim())
      .filter(Boolean);
    let cards: number[] = [];
    for (const line of lines) {
      const parsedCards = parseCardsLine(line);
      if (parsedCards) {
        cards = parsedCards;
        break;
      }
    }

    const won = total <= 21;
    const score = won ? total : 0;
    const grid =
      cards.length > 0 ? [cards.map(formatKeycapNumber).join("/")] : [];

    const urlDateMatch = text.match(TWENTY_ONEDLE_URL_DATE_RE);
    const puzzleDate =
      (urlDateMatch ? parseDateFromText(urlDateMatch[1]!) : null) ??
      getPuzzleDateFromEpoch(TWENTY_ONEDLE_EPOCH, puzzleNumber);

    const base: NotationEncodeInput = {
      gameSlug: "21dle",
      puzzleNumber,
      puzzleDate,
      score,
      maxScore: 21,
      won,
      summaryLabel: summarize21dle(total),
      grid,
      metadata: {
        total,
        cards,
        bust: !won,
        perfect: total === 21,
      },
    };

    const notation = this.encodeNotation(base);
    if (!TWENTY_ONEDLE_NOTATION_RE.test(notation)) return null;

    return {
      ...base,
      notation,
      notationVersion: 1,
    };
  },
};
