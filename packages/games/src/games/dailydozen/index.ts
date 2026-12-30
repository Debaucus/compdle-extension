import { decodeTokenRows, encodeTokenRows } from "../../notation.js";
import {
  formatDurationSeconds,
  getPuzzleDateFromEpoch,
  normalizeShareText,
  parseDurationSeconds,
  parseFormattedInt,
} from "../../normalize.js";
import type {
  DecodedScore,
  GameDefinition,
  NotationEncodeInput,
  ParsedScore,
} from "../../types.js";

const DAILYDOZEN_HINT_RE =
  /\bThe\s+Dozen:\s*Daily\s+Trivia\b|\bDaily\s+Dozen\s+Trivia\b|dailydozentrivia\.com/i;
const DAILYDOZEN_GAME_RE = /\bGame\s+#?(\d[\d,]*)\b/i;
const DAILYDOZEN_SCORE_RE = /\bScore:\s*((?:\d{1,3}(?:[,.'’ ]\d{3})+|\d+))\b/i;
const DAILYDOZEN_TIME_RE = /\bTime\s+(\d+:\d{2}(?::\d{2})?)\b/i;
const DAILYDOZEN_ROW_RE = /^[🟩🟪🟥⬜]{3}$/u;
const DAILYDOZEN_NOTATION_RE =
  /^s(\d+):c([0-9]):([GPRW]{3}\/[GPRW]{3}\/[GPRW]{3})(?:@t(\d+))?$/;

// Game 001 released on 2023-07-24, so puzzle #0 epoch is 2023-07-23
const DAILYDOZEN_EPOCH = "2023-07-23";

const DD_TO_ASCII: Record<string, string> = {
  "🟩": "G",
  "🟪": "P",
  "🟥": "R",
  "⬜": "W",
};

const ASCII_TO_DD: Record<string, string> = {
  G: "🟩",
  P: "🟪",
  R: "🟥",
  W: "⬜",
};

function sanitizeRow(line: string): string {
  return line.replace(/\uFE0F/g, "").replace(/[ \t]+/g, "");
}

function summarizeDailyDozen(score: number, correct: number): string {
  return `${score.toLocaleString("en-US")} pts (${correct}/9)`;
}

function countGridStats(grid: readonly string[]): {
  correct: number;
  doubleDips: number;
} {
  let correct = 0;
  let doubleDips = 0;
  for (const row of grid) {
    for (const ch of row) {
      if (ch === "🟩") {
        correct += 1;
      } else if (ch === "🟪") {
        correct += 1;
        doubleDips += 1;
      }
    }
  }
  return { correct, doubleDips };
}

export const dailydozenGame: GameDefinition = {
  slug: "dailydozen",
  name: "Daily Dozen",
  url: "https://dailydozentrivia.com/",
  accentColor: "#ec4899",
  icon: "🧠",
  description: "Answer 9 daily trivia questions across a 3×3 category grid.",
  direction: "higher_better",
  maxScore: 1000,
  epochDate: DAILYDOZEN_EPOCH,
  notationVersion: 1,
  encodeNotation(parsed: NotationEncodeInput): string {
    const cleanedGrid = parsed.grid.map(sanitizeRow);
    const rows = encodeTokenRows(cleanedGrid, DD_TO_ASCII);
    const correct =
      typeof parsed.metadata.correct === "number"
        ? parsed.metadata.correct
        : countGridStats(cleanedGrid).correct;
    const score = Math.max(0, Math.round(parsed.score));
    const timeSuffix =
      typeof parsed.metadata.timeSeconds === "number" &&
      parsed.metadata.timeSeconds > 0
        ? `@t${Math.round(parsed.metadata.timeSeconds)}`
        : "";
    return `s${score}:c${correct}:${rows}${timeSuffix}`;
  },
  decodeNotation(notation: string, version = 1): DecodedScore | null {
    if (version !== 1) return null;
    const match = notation.match(DAILYDOZEN_NOTATION_RE);
    if (!match) return null;

    const score = Number.parseInt(match[1]!, 10);
    const correct = Number.parseInt(match[2]!, 10);
    const grid = decodeTokenRows(match[3]!, ASCII_TO_DD);
    if (!grid || grid.length !== 3) return null;

    const { correct: gridCorrect, doubleDips } = countGridStats(grid);
    if (gridCorrect !== correct) return null;

    const timeSeconds =
      match[4] !== undefined ? Number.parseInt(match[4], 10) : undefined;
    const metadata: Record<string, unknown> = {
      points: score,
      correct,
      doubleDips,
    };
    if (timeSeconds !== undefined) {
      metadata.timeSeconds = timeSeconds;
    }

    return {
      summaryLabel: summarizeDailyDozen(score, correct),
      grid,
      metadata,
    };
  },
  parse(rawText: string): ParsedScore | null {
    const text = normalizeShareText(rawText);
    if (!DAILYDOZEN_HINT_RE.test(text)) return null;

    const gameMatch = text.match(DAILYDOZEN_GAME_RE);
    if (!gameMatch) return null;
    const puzzleNumber = parseFormattedInt(gameMatch[1]!);
    if (!Number.isFinite(puzzleNumber) || puzzleNumber <= 0) return null;

    const lines = text.split("\n").map((line) => line.trim()).filter(Boolean);
    const grid: string[] = [];
    for (const line of lines) {
      const cleaned = sanitizeRow(line);
      if (DAILYDOZEN_ROW_RE.test(cleaned)) {
        grid.push(cleaned);
      }
    }
    if (grid.length !== 3) return null;

    const { correct, doubleDips } = countGridStats(grid);
    const scoreMatch = text.match(DAILYDOZEN_SCORE_RE);
    const numericScore = scoreMatch
      ? parseFormattedInt(scoreMatch[1]!)
      : null;
    const score =
      numericScore !== null && Number.isFinite(numericScore)
        ? numericScore
        : correct * 100;

    const timeMatch = text.match(DAILYDOZEN_TIME_RE);
    const parsedTime = timeMatch ? parseDurationSeconds(timeMatch[1]!) : null;
    const timeSeconds =
      parsedTime !== null && parsedTime > 0 ? parsedTime : undefined;

    const metadata: Record<string, unknown> = {
      points: score,
      correct,
      doubleDips,
    };
    if (timeSeconds !== undefined) {
      metadata.timeSeconds = timeSeconds;
    }

    const base: NotationEncodeInput = {
      gameSlug: "dailydozen",
      puzzleNumber,
      puzzleDate: getPuzzleDateFromEpoch(DAILYDOZEN_EPOCH, puzzleNumber),
      score,
      maxScore: Math.max(1000, score),
      won: correct > 0,
      summaryLabel: summarizeDailyDozen(score, correct),
      grid,
      metadata,
    };
    const notation = this.encodeNotation(base);
    if (!DAILYDOZEN_NOTATION_RE.test(notation)) return null;

    return {
      ...base,
      notation,
      notationVersion: 1,
    };
  },
};

export { formatDurationSeconds };
