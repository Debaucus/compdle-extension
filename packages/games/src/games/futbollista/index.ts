import {
  getPuzzleDateFromEpoch,
  normalizeShareText,
  parseFormattedInt,
  stripEmojiVariationSelectors,
} from "../../normalize.js";
import type {
  DecodedScore,
  GameDefinition,
  NotationEncodeInput,
  ParsedScore,
} from "../../types.js";

// startDate = 2025-04-11 (#1) -> epoch (#0) is 2025-04-10
const EPOCH = "2025-04-10";
const NUM = "(?:\\d{1,3}(?:[,.'’ ]\\d{3})+|\\d+)";
const HEADER_RE = new RegExp(
  `^#?FutbolLISTa\\s+#?(${NUM})\\s+(${NUM})\\s*\\/\\s*(${NUM})\\b`,
  "iu",
);
const BAR_RE = /^[🟩⬛]+$/u;
const NOTATION_RE = /^fla(\d+)\/(\d+)m(\d+)$/;

export const futbollistaGame: GameDefinition = {
  slug: "futbollista",
  name: "Futbol List a",
  url: "https://playfootball.games/futbol-list-a/",
  accentColor: "#22c55e",
  icon: "📋",
  description:
    "Name as many footballers matching the daily prompt as possible before running out of tries.",
  direction: "higher_better",
  maxScore: 100,
  epochDate: EPOCH,
  notationVersion: 1,
  encodeNotation(parsed: NotationEncodeInput): string {
    const found = Math.max(0, Math.round(parsed.score));
    const total = Math.max(found, Math.round(parsed.maxScore || found));
    const misses = Math.max(0, Math.round(Number(parsed.metadata?.misses ?? 0)));
    return `fla${found}/${total}m${misses}`;
  },
  decodeNotation(notation: string, version = 1): DecodedScore | null {
    if (version !== 1) return null;
    const m = notation.match(NOTATION_RE);
    if (!m) return null;
    const found = Number.parseInt(m[1]!, 10);
    const total = Number.parseInt(m[2]!, 10);
    const misses = Number.parseInt(m[3]!, 10);
    return {
      summaryLabel: `${found}/${total}`,
      grid: found + misses > 0 ? [`${"🟩".repeat(found)}${"⬛".repeat(misses)}`] : [],
      metadata: { found, total, misses },
    };
  },
  parse(rawText: string): ParsedScore | null {
    const text = normalizeShareText(rawText);
    const lines = text.split("\n").map((l) => l.trim()).filter(Boolean);
    if (lines.length === 0) return null;

    const hm = lines[0]!.match(HEADER_RE);
    if (!hm) return null;
    const puzzleNumber = parseFormattedInt(hm[1]!);
    const found = parseFormattedInt(hm[2]!);
    const total = parseFormattedInt(hm[3]!);
    if (
      !Number.isFinite(puzzleNumber) ||
      puzzleNumber < 1 ||
      !Number.isFinite(found) ||
      !Number.isFinite(total) ||
      total <= 0
    ) {
      return null;
    }

    const barLine = lines
      .slice(1)
      .map(stripEmojiVariationSelectors)
      .find((l) => BAR_RE.test(l));
    const misses = barLine ? (barLine.match(/⬛/g) ?? []).length : 0;

    const base: NotationEncodeInput = {
      gameSlug: "futbollista",
      puzzleNumber,
      puzzleDate: getPuzzleDateFromEpoch(EPOCH, puzzleNumber),
      score: found,
      maxScore: total,
      won: found === total,
      summaryLabel: `${found}/${total}`,
      grid: found + misses > 0 ? [`${"🟩".repeat(found)}${"⬛".repeat(misses)}`] : [],
      metadata: { found, total, misses },
    };
    const notation = this.encodeNotation(base);
    if (!NOTATION_RE.test(notation)) return null;
    return { ...base, notation, notationVersion: 1 };
  },
};
