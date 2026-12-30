import {
  getPuzzleNumberForDate,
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

const MOVIETOMOVIE_HINT_RE = /\bMovie\s+to\s+Movie\b|movietomovie\.com/i;
const MOVIETOMOVIE_CHAIN_RE = /^🎬(?:(?:🧑[\u{1F3FB}-\u{1F3FF}]?|👤)🎬)+$/u;
const MOVIETOMOVIE_PAIR_RE = /^.+[➡→].+$/u;
const MOVIETOMOVIE_NOTATION_RE = /^h(\d+)$/;

const MOVIETOMOVIE_EPOCH = "2023-01-01";

function sanitizeChainLine(line: string): string {
  return line.replace(/\uFE0F/g, "").replace(/[ \t]+/g, "");
}

function summarizeMovieToMovie(hops: number): string {
  return hops === 1 ? "1 hop" : `${hops} hops`;
}

function buildChainGrid(hops: number): string[] {
  return [`🎬${"🧑🎬".repeat(hops)}`];
}

export const movietomovieGame: GameDefinition = {
  slug: "movietomovie",
  name: "Movie to Movie",
  url: "https://movietomovie.com/",
  accentColor: "#6366f1",
  icon: "🎞️",
  description:
    "Connect two movies through shared cast members in as few hops as possible.",
  direction: "lower_better",
  maxScore: 10,
  epochDate: MOVIETOMOVIE_EPOCH,
  notationVersion: 1,
  encodeNotation(parsed: NotationEncodeInput): string {
    const hops =
      typeof parsed.metadata.hops === "number"
        ? Math.round(parsed.metadata.hops)
        : Math.round(parsed.score);
    return `h${hops}`;
  },
  decodeNotation(notation: string, version = 1): DecodedScore | null {
    if (version !== 1) return null;
    const match = notation.match(MOVIETOMOVIE_NOTATION_RE);
    if (!match) return null;
    const hops = Number.parseInt(match[1]!, 10);
    if (hops < 1 || hops > 50) return null;
    return {
      summaryLabel: summarizeMovieToMovie(hops),
      grid: buildChainGrid(hops),
      metadata: { hops },
    };
  },
  parse(rawText: string, options?: ParseShareOptions): ParsedScore | null {
    const text = normalizeShareText(rawText);
    if (!MOVIETOMOVIE_HINT_RE.test(text)) return null;

    const lines = text.split("\n").map((line) => line.trim()).filter(Boolean);
    let chainMatch: string | null = null;
    let puzzleTitle: string | undefined;

    for (const line of lines) {
      const cleaned = sanitizeChainLine(line);
      if (!chainMatch && MOVIETOMOVIE_CHAIN_RE.test(cleaned)) {
        chainMatch = cleaned;
        continue;
      }
      if (
        !puzzleTitle &&
        !/^https?:\/\//i.test(line) &&
        !MOVIETOMOVIE_HINT_RE.test(line) &&
        MOVIETOMOVIE_PAIR_RE.test(line)
      ) {
        puzzleTitle = line;
      }
    }

    if (!chainMatch) return null;

    const movieCount = Array.from(chainMatch).filter((ch) => ch === "🎬").length;
    const hops = movieCount - 1;
    if (hops < 1 || hops > 50) return null;

    const puzzleDate =
      parseDateFromText(text) ??
      options?.fallbackDate ??
      new Date().toISOString().slice(0, 10);
    const puzzleNumber = getPuzzleNumberForDate(MOVIETOMOVIE_EPOCH, puzzleDate);

    const base: NotationEncodeInput = {
      gameSlug: "movietomovie",
      puzzleNumber,
      puzzleDate,
      score: hops,
      maxScore: Math.max(10, hops),
      won: true,
      summaryLabel: summarizeMovieToMovie(hops),
      grid: buildChainGrid(hops),
      metadata: { hops },
    };
    const notation = this.encodeNotation(base);
    if (!MOVIETOMOVIE_NOTATION_RE.test(notation)) return null;

    return {
      ...base,
      ...(puzzleTitle ? { puzzleTitle } : {}),
      notation,
      notationVersion: 1,
    };
  },
};
