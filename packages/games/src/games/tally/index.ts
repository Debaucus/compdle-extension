import {
  formatDurationSeconds,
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

// /api/numbers returned index 518 (#519) on 2026-12-23 -> #1 = 2025-07-23, epoch #0 = 2025-07-22
const TALLY_EPOCH = "2025-07-22";

const HEADER_RE = /^(?:🔟\s*)?#Tally\s+#((?:\d{1,3}(?:[,.'’ ]\d{3})+|\d+))\s*$/imu;
const ROW_RE = /^((?:🔴|🟢|⚪){5})(?:\s*⏱\s*(\d+):(\d{2}))?\s*$/u;
const NOTATION_RE = /^tl([WL])([0-5])(?::(\d+))?$/;

function buildRow(won: boolean, failures: number): string {
  if (!won) return "🔴🔴🔴🔴🔴";
  const clamped = Math.max(0, Math.min(4, failures));
  return `${"🔴".repeat(clamped)}🟢${"⚪".repeat(4 - clamped)}`;
}

function summarize(won: boolean, failures: number): string {
  if (!won) return "X (5 mistakes)";
  if (failures === 0) return "Perfect (0 mistakes)";
  return failures === 1 ? "1 mistake" : `${failures} mistakes`;
}

export const tallyGame: GameDefinition = {
  slug: "tally",
  name: "Tally",
  url: "https://tally-game.com/",
  accentColor: "#ef4444",
  icon: "🔟",
  description:
    "Connect up to four adjacent numbers that sum to 10 to clear the entire board with fewer than five mistakes.",
  direction: "lower_better",
  maxScore: 5,
  epochDate: TALLY_EPOCH,
  notationVersion: 1,
  encodeNotation(parsed: NotationEncodeInput): string {
    const failures = Math.max(0, Math.min(5, Math.round(parsed.score)));
    const timeSec = parsed.metadata?.timeSeconds;
    const tail =
      typeof timeSec === "number" && Number.isFinite(timeSec) && timeSec >= 0
        ? `:${Math.round(timeSec)}`
        : "";
    return `tl${parsed.won ? "W" : "L"}${failures}${tail}`;
  },
  decodeNotation(notation: string, version = 1): DecodedScore | null {
    if (version !== 1) return null;
    const m = notation.match(NOTATION_RE);
    if (!m) return null;
    const won = m[1] === "W";
    const failures = Number.parseInt(m[2]!, 10);
    const timeSeconds = m[3] !== undefined ? Number.parseInt(m[3], 10) : undefined;
    const row = buildRow(won, failures);
    const gridRow =
      timeSeconds !== undefined ? `${row} ⏱️ ${formatDurationSeconds(timeSeconds)}` : row;
    return {
      summaryLabel: summarize(won, failures),
      grid: [gridRow],
      metadata: {
        failures,
        ...(timeSeconds !== undefined ? { timeSeconds } : {}),
      },
    };
  },
  parse(rawText: string): ParsedScore | null {
    const text = normalizeShareText(rawText);
    const lines = text.split("\n").map((l) => l.trim().replace(/\uFE0F/g, "")).filter(Boolean);
    const hIdx = lines.findIndex((l) => HEADER_RE.test(l));
    if (hIdx === -1) return null;
    const hm = lines[hIdx]!.match(HEADER_RE)!;
    const puzzleNumber = parseFormattedInt(hm[1]!);
    if (!Number.isFinite(puzzleNumber) || puzzleNumber <= 0) return null;

    const rm = lines[hIdx + 1]?.match(ROW_RE);
    if (!rm) return null;
    const circles = [...rm[1]!];
    const hasGreen = circles.includes("🟢");
    const redCount = circles.filter((c) => c === "🔴").length;
    const won = hasGreen && redCount <= 4;
    const failures = won ? redCount : 5;
    const timeSeconds =
      rm[2] !== undefined && rm[3] !== undefined
        ? Number.parseInt(rm[2], 10) * 60 + Number.parseInt(rm[3], 10)
        : undefined;

    const gridRow =
      timeSeconds !== undefined
        ? `${buildRow(won, failures)} ⏱️ ${formatDurationSeconds(timeSeconds)}`
        : buildRow(won, failures);

    const base: NotationEncodeInput = {
      gameSlug: "tally",
      puzzleNumber,
      puzzleDate: getPuzzleDateFromEpoch(TALLY_EPOCH, puzzleNumber),
      score: failures,
      maxScore: 5,
      won,
      summaryLabel: summarize(won, failures),
      grid: [gridRow],
      metadata: {
        failures,
        ...(timeSeconds !== undefined ? { timeSeconds } : {}),
      },
    };
    const notation = this.encodeNotation(base);
    if (!NOTATION_RE.test(notation)) return null;
    return { ...base, notation, notationVersion: 1 };
  },
};
