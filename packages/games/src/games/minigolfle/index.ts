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

// #1 launched on 2025-09-30, so puzzle #0 epoch is 2025-09-29
const MINIGOLFLE_EPOCH = "2025-09-29";

const MINIGOLFLE_HEADER_RE = /^MINIGOLFLE\s+#((?:\d{1,3}(?:[,.'’ ]\d{3})+|\d+))\b/im;
const MINIGOLFLE_STROKES_RE =
  /^(?:(\d{1,2})\s*\+\s*(\d{1,2})\s*\+\s*(\d{1,2})\s*=\s*)?(\d{1,3})\s+STROKES?\b/im;
const MINIGOLFLE_NOTATION_RE = /^mg(\d{1,3})(?::(\d{1,2})\/(\d{1,2})\/(\d{1,2}))?$/;

function formatBreakdown(holes: number[], total: number): string {
  return holes.length === 3 ? `${holes.join(" + ")} = ${total} strokes` : `${total} strokes`;
}

export const minigolfleGame: GameDefinition = {
  slug: "minigolfle",
  name: "Minigolfle",
  url: "https://minigolfle.com/",
  accentColor: "#22c55e",
  icon: "⛳",
  description:
    "Complete 3 daily procedurally generated mini golf holes in as few strokes as possible.",
  direction: "lower_better",
  maxScore: 30,
  epochDate: MINIGOLFLE_EPOCH,
  notationVersion: 1,
  encodeNotation(parsed: NotationEncodeInput): string {
    const total = Math.round(parsed.score);
    if (!Number.isFinite(total) || total < 1 || total > 300) return "";
    const holes = parsed.metadata?.holes;
    if (
      Array.isArray(holes) &&
      holes.length === 3 &&
      holes.every((h) => typeof h === "number" && Number.isInteger(h) && h >= 1 && h <= 99)
    ) {
      return `mg${total}:${holes.join("/")}`;
    }
    return `mg${total}`;
  },
  decodeNotation(notation: string, version = 1): DecodedScore | null {
    if (version !== 1) return null;
    const match = notation.match(MINIGOLFLE_NOTATION_RE);
    if (!match) return null;
    const total = Number.parseInt(match[1]!, 10);
    if (!Number.isFinite(total) || total < 1 || total > 300) return null;
    const holes =
      match[2] && match[3] && match[4]
        ? [
            Number.parseInt(match[2], 10),
            Number.parseInt(match[3], 10),
            Number.parseInt(match[4], 10),
          ]
        : [];
    return {
      summaryLabel: total === 1 ? "1 stroke" : `${total} strokes`,
      grid: holes.length === 3 ? [`⛳ ${formatBreakdown(holes, total)}`] : [],
      metadata: holes.length === 3 ? { holes, total } : { total },
    };
  },
  parse(rawText: string): ParsedScore | null {
    const text = normalizeShareText(rawText);
    const headerMatch = text.match(MINIGOLFLE_HEADER_RE);
    if (!headerMatch) return null;
    const puzzleNumber = parseFormattedInt(headerMatch[1]!);
    if (!Number.isFinite(puzzleNumber) || puzzleNumber <= 0) return null;

    const strokesMatch = text.match(MINIGOLFLE_STROKES_RE);
    if (!strokesMatch) return null;

    const total = Number.parseInt(strokesMatch[4]!, 10);
    if (!Number.isFinite(total) || total < 1 || total > 300) return null;

    const holes =
      strokesMatch[1] && strokesMatch[2] && strokesMatch[3]
        ? [
            Number.parseInt(strokesMatch[1], 10),
            Number.parseInt(strokesMatch[2], 10),
            Number.parseInt(strokesMatch[3], 10),
          ]
        : [];
    if (holes.length === 3 && holes[0]! + holes[1]! + holes[2]! !== total) {
      return null;
    }

    const puzzleDate = getPuzzleDateFromEpoch(MINIGOLFLE_EPOCH, puzzleNumber);
    const base: NotationEncodeInput = {
      gameSlug: "minigolfle",
      puzzleNumber,
      puzzleDate,
      score: total,
      maxScore: 30,
      won: true,
      summaryLabel: total === 1 ? "1 stroke" : `${total} strokes`,
      grid: holes.length === 3 ? [`⛳ ${formatBreakdown(holes, total)}`] : [],
      metadata: holes.length === 3 ? { holes, total } : { total },
    };
    const notation = this.encodeNotation(base);
    if (!MINIGOLFLE_NOTATION_RE.test(notation)) return null;

    return {
      ...base,
      notation,
      notationVersion: 1,
    };
  },
};
