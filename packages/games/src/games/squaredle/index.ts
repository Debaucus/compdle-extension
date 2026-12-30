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

const SQUAREDLE_HEADER_RE =
  /\bSquaredle\s+#((?:\d{1,3}(?:[,.'’ ]\d{3})+|\d+))(?:\s+(\d+)\/(\d+)(?:\s+words?)?(?:\s+\(\+(\d+)\s+bonus(?:\s+words?)?\))?)?/i;
const SQUAREDLE_TIME_RE =
  /\b(?:in\s+)?(\d+:\d{2}(?::\d{2})?|\d+\s*(?:seconds?|secs?))\b/i;
const SQUAREDLE_ACCURACY_RE = /\((\d{1,3})%\s*accuracy\)/i;
const SQUAREDLE_NOTATION_RE =
  /^t(\d+)(?::w(\d+)\/(\d+)b(\d+)(?:a(\d{1,3}))?)?$/;
// Squaredle #1 launched on 2022-02-05, so puzzle #0 epoch is 2022-02-04
const SQUAREDLE_EPOCH = "2022-02-04";

function buildSquaredleDisplay(
  seconds: number,
  foundWords?: number,
  totalWords?: number,
  bonusWords = 0,
  accuracy?: number,
): {
  summaryLabel: string;
  grid: string[];
  metadata: Record<string, unknown>;
} {
  const safeSeconds = Math.max(0, Math.round(seconds));
  const timeStr = formatDurationSeconds(safeSeconds);

  if (foundWords !== undefined && totalWords !== undefined) {
    const summaryLabel =
      bonusWords > 0
        ? `${timeStr} (${foundWords}/${totalWords} +${bonusWords})`
        : `${timeStr} (${foundWords}/${totalWords})`;
    const wordLine =
      bonusWords > 0
        ? `🔤 ${foundWords}/${totalWords} (+${bonusWords} bonus)`
        : `🔤 ${foundWords}/${totalWords}`;
    const timeLine =
      accuracy !== undefined
        ? `⏱️ ${timeStr} (${accuracy}% accuracy)`
        : `⏱️ ${timeStr}`;

    return {
      summaryLabel,
      grid: [wordLine, timeLine],
      metadata: {
        seconds: safeSeconds,
        foundWords,
        totalWords,
        bonusWords,
        ...(accuracy !== undefined ? { accuracy } : {}),
      },
    };
  }

  return {
    summaryLabel: timeStr,
    grid: [],
    metadata: { seconds: safeSeconds },
  };
}

export const squaredleGame: GameDefinition = {
  slug: "squaredle",
  name: "Squaredle",
  url: "https://squaredle.app",
  accentColor: "#6366f1",
  icon: "🔤",
  description:
    "Swipe connecting letters in the grid to find every hidden daily word.",
  direction: "lower_better",
  maxScore: 3600,
  epochDate: SQUAREDLE_EPOCH,
  notationVersion: 1,
  encodeNotation(parsed: NotationEncodeInput): string {
    const seconds =
      typeof parsed.metadata.seconds === "number"
        ? parsed.metadata.seconds
        : parsed.score;
    const base = `t${Math.max(0, Math.round(seconds))}`;
    const foundWords = parsed.metadata.foundWords;
    const totalWords = parsed.metadata.totalWords;
    if (typeof foundWords === "number" && typeof totalWords === "number") {
      const bonusWords =
        typeof parsed.metadata.bonusWords === "number"
          ? parsed.metadata.bonusWords
          : 0;
      const accuracy = parsed.metadata.accuracy;
      const accSuffix = typeof accuracy === "number" ? `a${accuracy}` : "";
      return `${base}:w${foundWords}/${totalWords}b${bonusWords}${accSuffix}`;
    }
    return base;
  },
  decodeNotation(notation: string, version = 1): DecodedScore | null {
    if (version !== 1) return null;
    const match = notation.match(SQUAREDLE_NOTATION_RE);
    if (!match) return null;

    const seconds = Number.parseInt(match[1]!, 10);
    const foundWords =
      match[2] !== undefined ? Number.parseInt(match[2], 10) : undefined;
    const totalWords =
      match[3] !== undefined ? Number.parseInt(match[3], 10) : undefined;
    const bonusWords =
      match[4] !== undefined ? Number.parseInt(match[4], 10) : 0;
    const accuracy =
      match[5] !== undefined ? Number.parseInt(match[5], 10) : undefined;

    if (accuracy !== undefined && (accuracy < 0 || accuracy > 100)) {
      return null;
    }

    return buildSquaredleDisplay(
      seconds,
      foundWords,
      totalWords,
      bonusWords,
      accuracy,
    );
  },
  parse(rawText: string): ParsedScore | null {
    const text = normalizeShareText(rawText);
    const headerMatch = text.match(SQUAREDLE_HEADER_RE);
    if (!headerMatch) return null;

    const puzzleNumber = parseFormattedInt(headerMatch[1]!);
    const foundWords =
      headerMatch[2] !== undefined
        ? Number.parseInt(headerMatch[2], 10)
        : undefined;
    const totalWords =
      headerMatch[3] !== undefined
        ? Number.parseInt(headerMatch[3], 10)
        : undefined;
    const bonusWords =
      headerMatch[4] !== undefined ? Number.parseInt(headerMatch[4], 10) : 0;

    const remaining = text.replace(SQUAREDLE_HEADER_RE, " ");
    const timeMatch = remaining.match(SQUAREDLE_TIME_RE);
    if (!timeMatch) return null;

    const seconds = parseDurationSeconds(timeMatch[1]!);
    if (seconds === null || !Number.isFinite(seconds)) return null;

    const accMatch = remaining.match(SQUAREDLE_ACCURACY_RE);
    const parsedAcc = accMatch ? Number.parseInt(accMatch[1]!, 10) : undefined;
    const accuracy =
      parsedAcc !== undefined && parsedAcc >= 0 && parsedAcc <= 100
        ? parsedAcc
        : undefined;

    const won =
      foundWords !== undefined && totalWords !== undefined
        ? foundWords >= totalWords
        : true;
    const display = buildSquaredleDisplay(
      seconds,
      foundWords,
      totalWords,
      bonusWords,
      accuracy,
    );

    const base: NotationEncodeInput = {
      gameSlug: "squaredle",
      puzzleNumber,
      puzzleDate: getPuzzleDateFromEpoch(SQUAREDLE_EPOCH, puzzleNumber),
      score: Math.max(0, Math.round(seconds)),
      maxScore: 3600,
      won,
      summaryLabel: display.summaryLabel,
      grid: display.grid,
      metadata: display.metadata,
    };
    const notation = this.encodeNotation(base);
    if (!SQUAREDLE_NOTATION_RE.test(notation)) return null;

    return {
      ...base,
      notation,
      notationVersion: 1,
    };
  },
};
