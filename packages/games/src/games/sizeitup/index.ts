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

const SIZEITUP_REJECT_RE =
  /^(?:Practice|Admin)$|\/(?:pop-culture|geography|weigh-it-up)\b|[?&]practice=/im;
const SIZEITUP_HEADER_RE = /^Size\s+It\s+Up(?:\s*\n\s*|\s+)#((?:\d{1,3}(?:[,.'’ ]\d{3})+|\d+))\b/im;
const SIZEITUP_SCORE_RE = /^Score:\s*((?:\d{1,3}(?:[,.'’ ]\d{3})+|\d+))\s*\/\s*((?:\d{1,3}(?:[,.'’ ]\d{3})+|\d+))$/im;
const SIZEITUP_ROW_RE = /^([🟥⬜]{5})\s+(\d{1,3})\*?$/u;
const SIZEITUP_NOTATION_RE =
  /^si(\d{1,4})\/(\d{1,4}):(\d{1,3}(?:,\d{1,3}){0,9})$/;

const SIZEITUP_EPOCH = "2026-08-09";

function formatSizeItUpBar(pts: number): string {
  const clamped = Math.max(0, Math.min(100, Math.round(pts)));
  const filled = Math.round(clamped / 20);
  return `${"🟥".repeat(filled)}${"⬜".repeat(5 - filled)} ${clamped}`;
}

export const sizeitupGame: GameDefinition = {
  slug: "sizeitup",
  name: "Size It Up",
  url: "https://magnitudle.com/size-it-up",
  accentColor: "#ef4444",
  icon: "📏",
  description:
    "Resize 5 daily objects to their true real-world scale for up to 500 points.",
  direction: "higher_better",
  maxScore: 500,
  epochDate: SIZEITUP_EPOCH,
  notationVersion: 1,
  encodeNotation(parsed: NotationEncodeInput): string {
    const scores: number[] = [];
    for (const row of parsed.grid) {
      const m = row.trim().match(SIZEITUP_ROW_RE);
      if (!m) return "";
      const pts = Number.parseInt(m[2]!, 10);
      if (pts < 0 || pts > 100) return "";
      scores.push(pts);
    }
    if (scores.length === 0 || scores.length > 10) return "";
    const maxScore = Math.max(
      100,
      Math.min(
        2000,
        Math.round(
          typeof parsed.metadata?.maxScore === "number"
            ? parsed.metadata.maxScore
            : parsed.maxScore || scores.length * 100,
        ),
      ),
    );
    const score = Math.max(0, Math.min(maxScore, Math.round(parsed.score)));
    return `si${score}/${maxScore}:${scores.join(",")}`;
  },
  decodeNotation(notation: string, version = 1): DecodedScore | null {
    if (version !== 1) return null;
    const match = notation.match(SIZEITUP_NOTATION_RE);
    if (!match) return null;

    const score = Number.parseInt(match[1]!, 10);
    const maxScore = Number.parseInt(match[2]!, 10);
    if (maxScore < 100 || maxScore > 2000 || score < 0 || score > maxScore) {
      return null;
    }

    const roundPts = match[3]!.split(",").map((s) => Number.parseInt(s, 10));
    if (
      roundPts.length === 0 ||
      roundPts.length > 10 ||
      roundPts.some((p) => !Number.isFinite(p) || p < 0 || p > 100)
    ) {
      return null;
    }

    return {
      summaryLabel: `${score.toLocaleString("en-US")}/${maxScore.toLocaleString("en-US")}`,
      grid: roundPts.map(formatSizeItUpBar),
      metadata: { score, maxScore },
    };
  },
  parse(rawText: string): ParsedScore | null {
    const text = normalizeShareText(rawText);
    if (SIZEITUP_REJECT_RE.test(text)) return null;

    const headerMatch = text.match(SIZEITUP_HEADER_RE);
    if (!headerMatch) return null;

    const puzzleNumber = parseFormattedInt(headerMatch[1]!);
    if (puzzleNumber <= 0) return null;

    const scoreMatch = text.match(SIZEITUP_SCORE_RE);
    if (!scoreMatch) return null;

    const score = parseFormattedInt(scoreMatch[1]!);
    const maxScore = parseFormattedInt(scoreMatch[2]!);
    if (maxScore < 100 || maxScore > 2000 || score < 0 || score > maxScore) {
      return null;
    }

    const lines = text.split("\n").map((line) => line.trim()).filter(Boolean);
    const roundRows: string[] = [];
    for (const line of lines) {
      const rm = stripEmojiVariationSelectors(line).match(SIZEITUP_ROW_RE);
      if (!rm) continue;
      const pts = Number.parseInt(rm[2]!, 10);
      if (pts < 0 || pts > 100) return null;
      roundRows.push(formatSizeItUpBar(pts));
    }

    if (roundRows.length === 0 || roundRows.length > 10) return null;

    const puzzleDate = getPuzzleDateFromEpoch(SIZEITUP_EPOCH, puzzleNumber);
    const base: NotationEncodeInput = {
      gameSlug: "sizeitup",
      puzzleNumber,
      puzzleDate,
      score,
      maxScore,
      won: score > 0,
      summaryLabel: `${score.toLocaleString("en-US")}/${maxScore.toLocaleString("en-US")}`,
      grid: roundRows,
      metadata: { score, maxScore },
    };

    const notation = this.encodeNotation(base);
    if (!SIZEITUP_NOTATION_RE.test(notation)) return null;

    return {
      ...base,
      notation,
      notationVersion: 1,
    };
  },
};
