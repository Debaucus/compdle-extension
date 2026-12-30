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

const CINE2NERDLE_HEADER_RE =
  /^(?:CineNerdle|Cine2Nerdle)(?:\s+Critical)?\s+#((?:\d{1,3}(?:[,.'’ ]\d{3})+|\d+))\b/i;
const CINE2NERDLE_REVIEWS_RE = /\bReviews:\s*-?(\d+)\b/i;
const CINE2NERDLE_METRICS_RE = /\bMetrics:\s*-?(\d+)\b/i;
const CINE2NERDLE_INCORRECT_RE = /\bIncorrect:\s*-?(\d+)\b/i;
const CINE2NERDLE_FINAL_RE = /\bFinal\s+Score:\s*(\d+)\s*\/\s*(\d+)\b/i;
const CINE2NERDLE_NOTATION_RE = /^s(\d+)\/(\d+):r(\d+)-m(\d+)-i(\d+)$/;

// Verified from cinenerdle.app daycountDates: 2023-03-14 = #132, so puzzle #0 epoch is 2022-11-02
const CINE2NERDLE_EPOCH = "2022-11-02";

function buildCriticalGrid(
  reviews: number,
  metrics: number,
  incorrect: number,
): string[] {
  return [
    `Reviews: -${reviews}`,
    `Metrics: -${metrics}`,
    `Incorrect: -${incorrect}`,
  ];
}

export const cine2nerdleGame: GameDefinition = {
  slug: "cine2nerdle",
  name: "Cine2Nerdle (Critical)",
  url: "https://cinenerdle.app/puzzles/critical",
  accentColor: "#f97316",
  icon: "🍿",
  description:
    "Guess the daily movie from Letterboxd reviews and critical metrics.",
  direction: "higher_better",
  maxScore: 20,
  epochDate: CINE2NERDLE_EPOCH,
  resetUtcHour: 5,
  notationVersion: 1,
  encodeNotation(parsed: NotationEncodeInput): string {
    const score = Math.max(0, Math.round(parsed.score));
    const maxPoints = Math.max(1, Math.round(parsed.maxScore));
    const reviews =
      typeof parsed.metadata.reviewsPenalty === "number"
        ? Math.max(0, Math.round(parsed.metadata.reviewsPenalty))
        : 0;
    const metrics =
      typeof parsed.metadata.metricsPenalty === "number"
        ? Math.max(0, Math.round(parsed.metadata.metricsPenalty))
        : 0;
    const incorrect =
      typeof parsed.metadata.incorrectPenalty === "number"
        ? Math.max(0, Math.round(parsed.metadata.incorrectPenalty))
        : 0;
    return `s${score}/${maxPoints}:r${reviews}-m${metrics}-i${incorrect}`;
  },
  decodeNotation(notation: string, version = 1): DecodedScore | null {
    if (version !== 1) return null;
    const match = notation.match(CINE2NERDLE_NOTATION_RE);
    if (!match) return null;

    const finalScore = Number.parseInt(match[1]!, 10);
    const maxPoints = Number.parseInt(match[2]!, 10);
    const reviews = Number.parseInt(match[3]!, 10);
    const metrics = Number.parseInt(match[4]!, 10);
    const incorrect = Number.parseInt(match[5]!, 10);
    if (maxPoints <= 0 || finalScore > maxPoints) return null;

    return {
      summaryLabel: `${finalScore}/${maxPoints}`,
      grid: buildCriticalGrid(reviews, metrics, incorrect),
      metadata: {
        points: finalScore,
        maxPoints,
        reviewsPenalty: reviews,
        metricsPenalty: metrics,
        incorrectPenalty: incorrect,
      },
    };
  },
  parse(rawText: string): ParsedScore | null {
    const text = normalizeShareText(rawText);
    const lines = text.split("\n").map((line) => line.trim()).filter(Boolean);
    if (lines.length === 0) return null;

    const headerMatch = lines[0]?.match(CINE2NERDLE_HEADER_RE);
    if (!headerMatch) return null;

    const finalMatch = text.match(CINE2NERDLE_FINAL_RE);
    if (!finalMatch) return null;

    const reviewsMatch = text.match(CINE2NERDLE_REVIEWS_RE);
    const metricsMatch = text.match(CINE2NERDLE_METRICS_RE);
    const incorrectMatch = text.match(CINE2NERDLE_INCORRECT_RE);
    if (!reviewsMatch && !metricsMatch && !incorrectMatch) return null;

    const puzzleNumber = parseFormattedInt(headerMatch[1]!);
    const finalScore = Number.parseInt(finalMatch[1]!, 10);
    const maxPoints = Number.parseInt(finalMatch[2]!, 10);
    if (maxPoints <= 0 || finalScore > maxPoints) return null;

    const reviews = reviewsMatch ? Number.parseInt(reviewsMatch[1]!, 10) : 0;
    const metrics = metricsMatch ? Number.parseInt(metricsMatch[1]!, 10) : 0;
    const incorrect = incorrectMatch
      ? Number.parseInt(incorrectMatch[1]!, 10)
      : 0;

    const base: NotationEncodeInput = {
      gameSlug: "cine2nerdle",
      puzzleNumber,
      puzzleDate: getPuzzleDateFromEpoch(CINE2NERDLE_EPOCH, puzzleNumber),
      score: finalScore,
      maxScore: maxPoints,
      won: finalScore > 0,
      summaryLabel: `${finalScore}/${maxPoints}`,
      grid: buildCriticalGrid(reviews, metrics, incorrect),
      metadata: {
        points: finalScore,
        maxPoints,
        reviewsPenalty: reviews,
        metricsPenalty: metrics,
        incorrectPenalty: incorrect,
      },
    };
    const notation = this.encodeNotation(base);
    if (!CINE2NERDLE_NOTATION_RE.test(notation)) return null;

    return {
      ...base,
      notation,
      notationVersion: 1,
    };
  },
};
