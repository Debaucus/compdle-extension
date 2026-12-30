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

const MINI_HINT_RE =
  /\b(?:New York Times|NYT|The)\s+Mini(?:\s+Crossword)?\b|badges\/games\/mini\.html/i;
const MINI_TIME_RE =
  /\bin\s+(\d+:\d{2}(?::\d{2})?|\d+\s*(?:seconds?|secs?|s))\b|\b(\d+:\d{2}(?::\d{2})?)\b/i;
// The Mini launched on 2014-08-21, so puzzle #0 epoch is 2014-08-20
const MINI_EPOCH = "2014-08-20";

export const miniGame: GameDefinition = {
  slug: "mini",
  name: "The Mini",
  url: "https://www.nytimes.com/crosswords/game/mini",
  accentColor: "#60a5fa",
  icon: "✏️",
  description: "Solve the bite-sized 5×5 daily crossword as fast as you can.",
  direction: "lower_better",
  maxScore: 600,
  epochDate: MINI_EPOCH,
  notationVersion: 1,
  encodeNotation(parsed: NotationEncodeInput): string {
    return encodeDurationNotation(parsed.score);
  },
  decodeNotation(notation: string, version = 1): DecodedScore | null {
    return decodeDurationNotation(notation, version, formatDurationSeconds);
  },
  parse(rawText: string): ParsedScore | null {
    const text = normalizeShareText(rawText);
    if (!MINI_HINT_RE.test(text)) return null;

    const puzzleDate = parseDateFromText(text);
    if (!puzzleDate) return null;

    let seconds: number | null = null;
    const timeMatch = text.match(MINI_TIME_RE);
    if (timeMatch) {
      seconds = parseDurationSeconds(timeMatch[1] ?? timeMatch[2] ?? "");
    }
    if (seconds === null) {
      const urlTimeMatch = text.match(/[?&]t=(\d+)\b/);
      if (urlTimeMatch) seconds = Number.parseInt(urlTimeMatch[1]!, 10);
    }
    if (seconds === null || !Number.isFinite(seconds)) return null;

    const puzzleNumber = getPuzzleNumberForDate(MINI_EPOCH, puzzleDate);
    const base: NotationEncodeInput = {
      gameSlug: "mini",
      puzzleNumber,
      puzzleDate,
      score: seconds,
      maxScore: 600,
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
