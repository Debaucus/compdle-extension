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

const CUTLE_REJECT_RE = /\bMy\s+Cutle\s+Progress\b/i;
const CUTLE_HEADER_RE =
  /^Cutle\s+#((?:\d{1,3}(?:[,.'’ ]\d{3})+|\d+))(?:\s+Best)?:\s*(?:[^\d\n]*?)(\d{1,3}):(\d{1,3})\b/im;
const CUTLE_NOTATION_RE = /^c(\d{1,3}):(\d{1,3})$/;

const CUTLE_EPOCH = "2025-11-23";

function formatCutleBadge(left: number, right: number): string {
  const best = Math.min(left, right);
  if (best === 50) return "🎉 50:50 🎉";
  if (best >= 48) return `✔ ${left}:${right} ✔`;
  return `${left}:${right}`;
}

export const cutleGame: GameDefinition = {
  slug: "cutle",
  name: "Cutle",
  url: "https://pfiffel.com/cutle/",
  accentColor: "#ec4899",
  icon: "✂️",
  description:
    "Slice the daily shape into two equal 50:50 halves with a single cut.",
  direction: "higher_better",
  maxScore: 50,
  epochDate: CUTLE_EPOCH,
  resetUtcHour: 0,
  notationVersion: 1,
  encodeNotation(parsed: NotationEncodeInput): string {
    const rawLeft = parsed.metadata?.left;
    const rawRight = parsed.metadata?.right;
    if (
      typeof rawLeft === "number" &&
      typeof rawRight === "number" &&
      Number.isInteger(rawLeft) &&
      Number.isInteger(rawRight) &&
      rawLeft >= 0 &&
      rawRight >= 0 &&
      rawLeft + rawRight === 100
    ) {
      return `c${rawLeft}:${rawRight}`;
    }
    const left = Math.max(0, Math.min(50, Math.round(parsed.score)));
    return `c${left}:${100 - left}`;
  },
  decodeNotation(notation: string, version = 1): DecodedScore | null {
    if (version !== 1) return null;
    const match = notation.match(CUTLE_NOTATION_RE);
    if (!match) return null;

    const left = Number.parseInt(match[1]!, 10);
    const right = Number.parseInt(match[2]!, 10);
    if (left < 0 || right < 0 || left + right !== 100) return null;

    return {
      summaryLabel: `${left}:${right}`,
      grid: [formatCutleBadge(left, right)],
      metadata: { left, right },
    };
  },
  parse(rawText: string): ParsedScore | null {
    const text = normalizeShareText(rawText);
    if (CUTLE_REJECT_RE.test(text)) return null;

    const headerMatch = text.match(CUTLE_HEADER_RE);
    if (!headerMatch) return null;

    const puzzleNumber = parseFormattedInt(headerMatch[1]!);
    if (puzzleNumber <= 0) return null;

    const left = Number.parseInt(headerMatch[2]!, 10);
    const right = Number.parseInt(headerMatch[3]!, 10);
    if (left < 0 || right < 0 || left + right !== 100) return null;

    const score = Math.min(left, right);
    const won = score >= 48;
    const puzzleDate =
      parseDateFromText(text) ??
      getPuzzleDateFromEpoch(CUTLE_EPOCH, puzzleNumber);

    const base: NotationEncodeInput = {
      gameSlug: "cutle",
      puzzleNumber,
      puzzleDate,
      score,
      maxScore: 50,
      won,
      summaryLabel: `${left}:${right}`,
      grid: [formatCutleBadge(left, right)],
      metadata: { left, right },
    };

    const notation = this.encodeNotation(base);
    if (!CUTLE_NOTATION_RE.test(notation)) return null;

    return {
      ...base,
      notation,
      notationVersion: 1,
    };
  },
};
