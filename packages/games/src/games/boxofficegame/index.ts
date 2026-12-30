import {
  getPuzzleNumberForDate,
  normalizeShareText,
  parseDateFromText,
  parseFormattedInt,
} from "../../normalize.js";
import type {
  DecodedScore,
  GameDefinition,
  NotationEncodeInput,
  ParseShareOptions,
  ParsedScore,
} from "../../types.js";

const BOXOFFICE_HINT_RE = /\bboxofficega\.me\b/i;
const BOXOFFICE_MOVIE_RE = /^([✅❌])\s*(\d[\d,]*)$/u;
const BOXOFFICE_BONUS_RE = /^➕\s*(\d[\d,]*)$/u;
const BOXOFFICE_TOTAL_RE = /^🏆\s*(\d[\d,]*)$/u;
const BOXOFFICE_NOTATION_RE =
  /^t(\d+):([WL]\d+(?:\/[WL]\d+)*)(?:\+b(\d+))?$/;

const BOXOFFICE_EPOCH = "2022-04-01";

function summarizeBoxOffice(total: number): string {
  return `${total.toLocaleString("en-US")} pts`;
}

export const boxofficegameGame: GameDefinition = {
  slug: "boxofficegame",
  name: "Box-office Game",
  url: "https://boxofficega.me/",
  accentColor: "#eab308",
  icon: "🎟️",
  description:
    "Guess the top 5 movies from a historical box office weekend.",
  direction: "higher_better",
  maxScore: 1000,
  epochDate: BOXOFFICE_EPOCH,
  notationVersion: 1,
  encodeNotation(parsed: NotationEncodeInput): string {
    const tokens: string[] = [];
    let bonus = 0;
    for (const row of parsed.grid) {
      const mMovie = row.match(BOXOFFICE_MOVIE_RE);
      if (mMovie) {
        const pts = parseFormattedInt(mMovie[2]!);
        tokens.push(`${mMovie[1] === "✅" ? "W" : "L"}${pts}`);
        continue;
      }
      const mBonus = row.match(BOXOFFICE_BONUS_RE);
      if (mBonus) {
        bonus = parseFormattedInt(mBonus[1]!);
      }
    }
    const total = Math.max(0, Math.round(parsed.score));
    const bonusSuffix = bonus > 0 ? `+b${bonus}` : "";
    return `t${total}:${tokens.join("/")}${bonusSuffix}`;
  },
  decodeNotation(notation: string, version = 1): DecodedScore | null {
    if (version !== 1) return null;
    const match = notation.match(BOXOFFICE_NOTATION_RE);
    if (!match) return null;

    const total = Number.parseInt(match[1]!, 10);
    const items = match[2]!.split("/");
    const grid: string[] = [];
    let correct = 0;
    for (const item of items) {
      const flag = item[0];
      const pts = Number.parseInt(item.slice(1), 10);
      if (flag === "W") {
        correct += 1;
        grid.push(`✅ ${pts}`);
      } else {
        grid.push(`❌ ${pts}`);
      }
    }
    const bonus = match[3] ? Number.parseInt(match[3], 10) : 0;
    if (bonus > 0) {
      grid.push(`➕ ${bonus}`);
    }

    const metadata: Record<string, unknown> = {
      points: total,
      correct,
    };
    if (bonus > 0) {
      metadata.bonus = bonus;
    }

    return {
      summaryLabel: summarizeBoxOffice(total),
      grid,
      metadata,
    };
  },
  parse(rawText: string, options?: ParseShareOptions): ParsedScore | null {
    const text = normalizeShareText(rawText);
    if (!BOXOFFICE_HINT_RE.test(text)) return null;

    const lines = text.split("\n").map((line) => line.trim()).filter(Boolean);
    const grid: string[] = [];
    let puzzleTitle: string | undefined;
    let correct = 0;
    let movieSum = 0;
    let bonus = 0;
    let explicitTotal: number | null = null;
    let seenMovieRow = false;

    for (const line of lines) {
      const mMovie = line.match(BOXOFFICE_MOVIE_RE);
      if (mMovie) {
        seenMovieRow = true;
        const wonRow = mMovie[1] === "✅";
        const pts = parseFormattedInt(mMovie[2]!);
        if (wonRow) correct += 1;
        movieSum += pts;
        grid.push(`${mMovie[1]} ${pts}`);
        continue;
      }

      const mBonus = line.match(BOXOFFICE_BONUS_RE);
      if (mBonus) {
        bonus = parseFormattedInt(mBonus[1]!);
        continue;
      }

      const mTotal = line.match(BOXOFFICE_TOTAL_RE);
      if (mTotal) {
        explicitTotal = parseFormattedInt(mTotal[1]!);
        continue;
      }

      if (
        !seenMovieRow &&
        !puzzleTitle &&
        !BOXOFFICE_HINT_RE.test(line) &&
        !/^https?:\/\//i.test(line) &&
        (parseDateFromText(line) !== null || /\d{4}/.test(line))
      ) {
        puzzleTitle = line;
      }
    }

    if (grid.length === 0 || grid.length > 5) return null;
    if (bonus > 0) {
      grid.push(`➕ ${bonus}`);
    }

    const total = explicitTotal ?? movieSum + bonus;
    const puzzleDate =
      options?.fallbackDate ?? new Date().toISOString().slice(0, 10);
    const puzzleNumber = getPuzzleNumberForDate(BOXOFFICE_EPOCH, puzzleDate);

    const metadata: Record<string, unknown> = {
      points: total,
      correct,
    };
    if (bonus > 0) {
      metadata.bonus = bonus;
    }

    const base: NotationEncodeInput = {
      gameSlug: "boxofficegame",
      puzzleNumber,
      puzzleDate,
      score: total,
      maxScore: Math.max(1000, total),
      won: total > 0,
      summaryLabel: summarizeBoxOffice(total),
      grid,
      metadata,
    };
    const notation = this.encodeNotation(base);
    if (!BOXOFFICE_NOTATION_RE.test(notation)) return null;

    return {
      ...base,
      ...(puzzleTitle ? { puzzleTitle } : {}),
      notation,
      notationVersion: 1,
    };
  },
};
