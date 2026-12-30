import {
  decodeDurationNotation,
  encodeDurationNotation,
} from "../../notation.js";
import {
  formatDurationSeconds,
  getPuzzleNumberForDate,
  normalizeShareText,
  parseDateFromText,
  parseDurationSeconds,
} from "../../normalize.js";
import type {
  DecodedScore,
  GameDefinition,
  NotationEncodeInput,
  ParsedScore,
} from "../../types.js";

const MINI_HINT_RE = /\bMini\b|badges\/games\/mini\.html/i;
const CROSSWORD_HINT_RE =
  /\b(?:New York Times|NYT)\s+(?:Daily\s+)?Crossword\b|badges\/games\/daily\.html/i;
const CROSSWORD_TIME_RE =
  /\bin\s+(\d+:\d{2}(?::\d{2})?|\d+\s*(?:seconds?|secs?|s))\b|\b(\d+:\d{2}(?::\d{2})?)\b/i;
// NYT Daily Crossword launched on 1942-02-15
const CROSSWORD_EPOCH = "1942-02-15";

export const crosswordGame: GameDefinition = {
  slug: "crossword",
  name: "Crossword",
  url: "https://www.nytimes.com/crosswords/game/daily",
  accentColor: "#a8a29e",
  icon: "🗞️",
  description: "Solve the classic full-sized daily New York Times Crossword.",
  direction: "lower_better",
  maxScore: 3600,
  epochDate: CROSSWORD_EPOCH,
  notationVersion: 1,
  encodeNotation(parsed: NotationEncodeInput): string {
    return encodeDurationNotation(parsed.score);
  },
  decodeNotation(notation: string, version = 1): DecodedScore | null {
    return decodeDurationNotation(notation, version, formatDurationSeconds);
  },
  parse(rawText: string): ParsedScore | null {
    const text = normalizeShareText(rawText);
    if (MINI_HINT_RE.test(text)) return null;
    if (!CROSSWORD_HINT_RE.test(text)) return null;

    const puzzleDate = parseDateFromText(text);
    if (!puzzleDate) return null;

    let seconds: number | null = null;
    const timeMatch = text.match(CROSSWORD_TIME_RE);
    if (timeMatch) {
      seconds = parseDurationSeconds(timeMatch[1] ?? timeMatch[2] ?? "");
    }
    if (seconds === null) {
      const urlTimeMatch = text.match(/[?&]t=(\d+)\b/);
      if (urlTimeMatch) seconds = Number.parseInt(urlTimeMatch[1]!, 10);
    }
    if (seconds === null || !Number.isFinite(seconds)) return null;

    const puzzleNumber = getPuzzleNumberForDate(CROSSWORD_EPOCH, puzzleDate);
    const base: NotationEncodeInput = {
      gameSlug: "crossword",
      puzzleNumber,
      puzzleDate,
      score: seconds,
      maxScore: 3600,
      won: true,
      summaryLabel: formatDurationSeconds(seconds),
      grid: [],
      metadata: { seconds },
    };

    return {
      ...base,
      notation: this.encodeNotation(base),
      notationVersion: 1,
    };
  },
};
