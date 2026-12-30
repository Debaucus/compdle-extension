import {
  normalizeShareText,
  parseDateFromText,
} from "../../normalize.js";
import type {
  DecodedScore,
  GameDefinition,
  NotationEncodeInput,
  ParseShareOptions,
  ParsedScore,
} from "../../types.js";

const CHESSCOM_HEADER_RE =
  /\b(?:I\s+solved|Chess\.com)\b[^\n]{0,40}\bDaily\s+Puzzle\b/i;
const CHESSCOM_HEARTS_RE = /((?:💚|❤️|♥️|🤍|🖤|💔){1,10})/u;
const CHESSCOM_FRAC_RE = /\b(\d{1,2})\s*\/\s*(\d{1,2})\b/;
const CHESSCOM_NOTATION_RE = /^ccd(\d{1,2})\/(\d{1,2})(?::([GWB]{1,10}))?$/;

const EMOJI_TO_CODE: Record<string, string> = {
  "💚": "G",
  "❤️": "B",
  "♥️": "B",
  "💔": "B",
  "🖤": "B",
  "🤍": "W",
};

const CODE_TO_EMOJI: Record<string, string> = {
  G: "💚",
  B: "🖤",
  W: "🤍",
};

export const chesscomdailyGame: GameDefinition = {
  slug: "chesscomdaily",
  name: "Chess.com Daily Puzzle",
  url: "https://www.chess.com/daily-chess-puzzle",
  accentColor: "#769656",
  icon: "♜",
  description:
    "Solve today's curated Chess.com tactical puzzle and keep all your hearts intact.",
  direction: "higher_better",
  maxScore: 5,
  epochDate: "2007-01-01",
  notationVersion: 1,
  encodeNotation(parsed: NotationEncodeInput): string {
    const maxScore = Math.round(parsed.maxScore || 5);
    const score = Math.round(parsed.score);
    if (
      !Number.isFinite(score) ||
      !Number.isFinite(maxScore) ||
      score < 0 ||
      score > maxScore ||
      maxScore < 1 ||
      maxScore > 10
    ) {
      return "";
    }
    const hearts =
      typeof parsed.metadata?.hearts === "string"
        ? parsed.metadata.hearts.replace(/[^GWB]/g, "").slice(0, 10)
        : "";
    return hearts ? `ccd${score}/${maxScore}:${hearts}` : `ccd${score}/${maxScore}`;
  },
  decodeNotation(notation: string, version = 1): DecodedScore | null {
    if (version !== 1) return null;
    const match = notation.match(CHESSCOM_NOTATION_RE);
    if (!match) return null;
    const score = Number.parseInt(match[1]!, 10);
    const maxScore = Number.parseInt(match[2]!, 10);
    if (score < 0 || score > maxScore || maxScore < 1 || maxScore > 10) {
      return null;
    }
    const hearts = match[3] ?? "";
    return {
      summaryLabel: `${score}/${maxScore}`,
      grid: hearts
        ? [[...hearts].map((c) => CODE_TO_EMOJI[c] ?? "💚").join("")]
        : [],
      metadata: { score, maxScore, ...(hearts ? { hearts } : {}) },
    };
  },
  parse(rawText: string, options?: ParseShareOptions): ParsedScore | null {
    const text = normalizeShareText(rawText);
    if (!CHESSCOM_HEADER_RE.test(text)) return null;

    const heartsMatch = text.match(CHESSCOM_HEARTS_RE);
    const fracMatch = text.match(CHESSCOM_FRAC_RE);
    if (!heartsMatch && !fracMatch) return null;

    const heartChars = heartsMatch
      ? Array.from(heartsMatch[1]!).filter((ch) => ch !== "\uFE0F")
      : [];
    const hearts = heartChars.map((ch) => EMOJI_TO_CODE[ch] ?? "W").join("");

    let score = fracMatch ? Number.parseInt(fracMatch[1]!, 10) : 0;
    let maxScore = fracMatch ? Number.parseInt(fracMatch[2]!, 10) : 0;
    if (!fracMatch && hearts) {
      score = [...hearts].filter((c) => c === "G").length;
      maxScore = hearts.length;
    }
    if (
      !Number.isFinite(score) ||
      !Number.isFinite(maxScore) ||
      score < 0 ||
      score > maxScore ||
      maxScore < 1 ||
      maxScore > 10
    ) {
      return null;
    }

    const puzzleDate =
      parseDateFromText(text) ??
      options?.fallbackDate ??
      new Date().toISOString().slice(0, 10);
    const dateNum = Number.parseInt(puzzleDate.replace(/-/g, ""), 10);

    const grid = hearts
      ? [[...hearts].map((c) => CODE_TO_EMOJI[c] ?? "💚").join("")]
      : [];
    const base: NotationEncodeInput = {
      gameSlug: "chesscomdaily",
      puzzleNumber: dateNum,
      puzzleDate,
      score,
      maxScore,
      won: score > 0,
      summaryLabel: `${score}/${maxScore}`,
      grid,
      metadata: { score, maxScore, ...(hearts ? { hearts } : {}) },
    };
    const notation = this.encodeNotation(base);
    if (!CHESSCOM_NOTATION_RE.test(notation)) return null;

    return {
      ...base,
      notation,
      notationVersion: 1,
    };
  },
};
