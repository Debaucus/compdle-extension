import {
  FORMATTED_INT_SOURCE,
  getPuzzleDateFromEpoch,
  normalizeFormattedDecimalString,
  normalizeShareText,
  parseFormattedFloat,
  parseFormattedInt,
  stripEmojiVariationSelectors,
} from "../../normalize.js";
import type {
  DecodedScore,
  GameDefinition,
  NotationEncodeInput,
  ParsedScore,
} from "../../types.js";

// cramdle.com bundle.js: Math.round((Date.parse(date) - Date.parse("2026-10-11")) / 86400000) + 1
// => #1 = 2026-10-11, epoch (#0) = 2026-10-10, #81 = 2026-12-30
export const CRAMDLE_EPOCH = "2026-10-10";

const HEADER_RE = new RegExp(`^Cramdle\\s+#?(${FORMATTED_INT_SOURCE})(?:\\s*📦)?\\s*$`, "imu");
const TIMED_RE = /^⏱\s*([\d,. '’]+)\s*m(?:²|2|\^2)\s*$/iu;
const ENDLESS_RE = /^🔮\s*([\d,. '’]+)\s*m(?:²|2|\^2)\s*$/iu;
const NOTATION_RE = /^crd(\d+(?:\.\d+)?)(?:\/e(\d+(?:\.\d+)?))?$/;

function formatAreaString(raw: string): string | null {
  const normalized = normalizeFormattedDecimalString(raw);
  if (!normalized || !/^\d+(?:\.\d+)?$/.test(normalized)) return null;
  const num = Number.parseFloat(normalized);
  if (!Number.isFinite(num) || num <= 0) return null;
  return normalized;
}

function buildDisplay(timedStr: string, endlessStr?: string): {
  summaryLabel: string;
  grid: string[];
  metadata: Record<string, unknown>;
} {
  const timedArea = Number.parseFloat(timedStr);
  const grid = [`⏱️ ${timedStr} m²`];
  const metadata: Record<string, unknown> = { timedArea };
  if (endlessStr) {
    const endlessArea = Number.parseFloat(endlessStr);
    grid.push(`🔮 ${endlessStr} m²`);
    metadata.endlessArea = endlessArea;
  }
  return {
    summaryLabel: `${timedStr} m²`,
    grid,
    metadata,
  };
}

export const cramdleGame: GameDefinition = {
  slug: "cramdle",
  name: "Cramdle",
  url: "https://cramdle.com/",
  accentColor: "#1084d0",
  icon: "📦",
  description: "Pack oddly shaped museum artifacts into the smallest possible box before the 90-second shift ends.",
  direction: "lower_better",
  maxScore: 100,
  epochDate: CRAMDLE_EPOCH,
  notationVersion: 1,
  encodeNotation(parsed: NotationEncodeInput): string {
    const timedLine = (parsed.grid[0] ?? "").trim();
    const timedMatch = stripEmojiVariationSelectors(timedLine).match(TIMED_RE);
    const timedStr = timedMatch
      ? formatAreaString(timedMatch[1]!)
      : Number.isFinite(parsed.score) && parsed.score > 0
        ? parsed.score.toFixed(2)
        : null;
    if (!timedStr) return "";

    const endlessLine = (parsed.grid[1] ?? "").trim();
    const endlessMatch = stripEmojiVariationSelectors(endlessLine).match(ENDLESS_RE);
    const endlessStr = endlessMatch ? formatAreaString(endlessMatch[1]!) : null;
    return endlessStr ? `crd${timedStr}/e${endlessStr}` : `crd${timedStr}`;
  },
  decodeNotation(notation: string, version = 1): DecodedScore | null {
    if (version !== 1) return null;
    const match = notation.match(NOTATION_RE);
    if (!match) return null;
    const timedStr = match[1]!;
    const endlessStr = match[2];
    const timedVal = Number.parseFloat(timedStr);
    if (!Number.isFinite(timedVal) || timedVal <= 0) return null;
    if (endlessStr !== undefined) {
      const endlessVal = Number.parseFloat(endlessStr);
      if (!Number.isFinite(endlessVal) || endlessVal <= 0) return null;
    }
    return buildDisplay(timedStr, endlessStr);
  },
  mergeNotation(existingNotation: string, incomingNotation: string, version = 1) {
    if (version !== 1) return null;
    const ex = existingNotation.match(NOTATION_RE);
    const inc = incomingNotation.match(NOTATION_RE);
    if (!ex || !inc) return null;

    const exTimed = Number.parseFloat(ex[1]!);
    const incTimed = Number.parseFloat(inc[1]!);
    if (!Number.isFinite(exTimed) || !Number.isFinite(incTimed)) return null;
    const bestTimedStr = incTimed < exTimed ? inc[1]! : ex[1]!;
    const bestTimed = Math.min(exTimed, incTimed);

    let bestEndlessStr: string | undefined;
    if (ex[2] && inc[2]) {
      bestEndlessStr =
        Number.parseFloat(inc[2]) < Number.parseFloat(ex[2]) ? inc[2] : ex[2];
    } else {
      bestEndlessStr = inc[2] ?? ex[2];
    }

    const notation = bestEndlessStr
      ? `crd${bestTimedStr}/e${bestEndlessStr}`
      : `crd${bestTimedStr}`;
    return {
      notation,
      score: bestTimed,
      maxScore: 100,
      won: true,
    };
  },
  parse(rawText: string): ParsedScore | null {
    const text = normalizeShareText(rawText);
    const lines = text.split("\n").map((l) => l.trim()).filter(Boolean);
    const headerIdx = lines.findIndex((l) => HEADER_RE.test(l));
    if (headerIdx < 0) return null;

    const headerMatch = lines[headerIdx]!.match(HEADER_RE);
    if (!headerMatch) return null;

    const puzzleNumber = parseFormattedInt(headerMatch[1]!);
    if (!Number.isFinite(puzzleNumber) || puzzleNumber <= 0) return null;

    let timedStr: string | null = null;
    let endlessStr: string | undefined;

    for (const rawLine of lines.slice(headerIdx + 1)) {
      const clean = stripEmojiVariationSelectors(rawLine);
      const tm = clean.match(TIMED_RE);
      if (tm && !timedStr) {
        timedStr = formatAreaString(tm[1]!);
        continue;
      }
      const em = clean.match(ENDLESS_RE);
      if (em && !endlessStr) {
        const candidate = formatAreaString(em[1]!);
        if (candidate) endlessStr = candidate;
      }
    }

    if (!timedStr) return null;
    const timedArea = parseFormattedFloat(timedStr);
    if (!Number.isFinite(timedArea) || timedArea <= 0) return null;

    const display = buildDisplay(timedStr, endlessStr);
    const base: NotationEncodeInput = {
      gameSlug: "cramdle",
      puzzleNumber,
      puzzleDate: getPuzzleDateFromEpoch(CRAMDLE_EPOCH, puzzleNumber),
      score: timedArea,
      maxScore: 100,
      won: true,
      summaryLabel: display.summaryLabel,
      grid: display.grid,
      metadata: display.metadata,
    };
    const notation = this.encodeNotation(base);
    if (!NOTATION_RE.test(notation)) return null;
    return { ...base, notation, notationVersion: 1 };
  },
};
