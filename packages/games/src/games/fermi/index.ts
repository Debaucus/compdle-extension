import {
  getPuzzleDateFromEpoch,
  normalizeFormattedDecimalString,
  normalizeShareText,
  parseFormattedFloat,
  parseFormattedInt,
} from "../../normalize.js";
import type {
  DecodedScore,
  GameDefinition,
  NotationEncodeInput,
  ParsedScore,
} from "../../types.js";

const FERMI_HEADER_RE =
  /^Fermi(?:\s*[·•\-–—]?\s*(?:Daily\s+)?(?:No\.?|#)\s*|\s+)((?:\d{1,3}(?:[,.'’ ]\d{3})+|\d+))\b/i;
const FERMI_QUESTION_RE =
  /^(\d{1,2})\s+(?:([↑↓✓✔🎯=•])\s*)?([\d,. '’]+)\s*[×x]$/iu;
const FERMI_SUMMARY_RE =
  /([\d,. '’]+)\s*[×x]\s*score(?:\s*[·•\-–—|]\s*(.+)|\s+\(([^)]+)\)|\s+(top\s+\d+(?:[.,]\d+)?%))?/i;
const FERMI_PERCENTILE_NUM_RE = /(\d+(?:\.\d+)?)\s*%/;
const FERMI_NOTATION_RE =
  /^(\d+(?:\.\d+)?):((?:\d{1,2}[udcktebn]\d+(?:\.\d+)?(?:\/\d{1,2}[udcktebn]\d+(?:\.\d+)?)*)?)(?:@(\d+(?:\.\d+)?))?$/;
// No. 115 was on 2026-11-18, so puzzle #0 epoch is 2026-07-26
const FERMI_EPOCH = "2026-07-26";

const DIR_TO_ASCII: Record<string, string> = {
  "↑": "u",
  "↓": "d",
  "✓": "c",
  "✔": "k",
  "🎯": "t",
  "=": "e",
  "•": "b",
};

const ASCII_TO_DIR: Record<string, string> = {
  u: "↑",
  d: "↓",
  c: "✓",
  k: "✔",
  t: "🎯",
  e: "=",
  b: "•",
  n: "",
};

function formatMultiplier(value: number): string {
  if (Number.isInteger(value)) return `${value}`;
  const fixed = value.toFixed(2);
  return fixed.replace(/(\.\d[1-9])0+$/, "$1").replace(/\.00$/, "");
}

export const fermiGame: GameDefinition = {
  slug: "fermi",
  name: "Fermi",
  url: "https://fermi.gg",
  accentColor: "#f59e0b",
  icon: "📐",
  description: "Estimate 3 wild numbers in one shot each | closer to 1× wins.",
  direction: "lower_better",
  maxScore: 100,
  epochDate: FERMI_EPOCH,
  notationVersion: 1,
  resetUtcHour: 5,
  encodeNotation(parsed: NotationEncodeInput): string {
    const encodedQuestions: string[] = [];
    for (const line of parsed.grid) {
      const qMatch = line.match(FERMI_QUESTION_RE);
      if (!qMatch) continue;
      const idx = qMatch[1]!.padStart(2, "0");
      const dir = qMatch[2] ? (DIR_TO_ASCII[qMatch[2]] ?? "n") : "n";
      const valStr = normalizeFormattedDecimalString(qMatch[3]!);
      if (!/^\d+(?:\.\d+)?$/.test(valStr)) continue;
      encodedQuestions.push(`${idx}${dir}${valStr}`);
    }
    const rawPct =
      typeof parsed.metadata.percentile === "string"
        ? parsed.metadata.percentile
        : undefined;
    const pctMatch = rawPct?.match(FERMI_PERCENTILE_NUM_RE);
    const pctSuffix = pctMatch ? `@${pctMatch[1]}` : "";
    return `${parsed.score}:${encodedQuestions.join("/")}${pctSuffix}`;
  },
  decodeNotation(notation: string, version = 1): DecodedScore | null {
    if (version !== 1) return null;
    const match = notation.match(FERMI_NOTATION_RE);
    if (!match) return null;
    const score = Number.parseFloat(match[1]!);
    const questionsPart = match[2] ?? "";
    const pctPart = match[3];

    const grid: string[] = [];
    const multipliers: number[] = [];

    if (questionsPart) {
      for (const q of questionsPart.split("/")) {
        const qm = q.match(/^(\d{1,2})([udcktebn])(\d+(?:\.\d+)?)$/);
        if (!qm) return null;
        const idx = qm[1]!.padStart(2, "0");
        const dirSymbol = ASCII_TO_DIR[qm[2]!] ?? "";
        const valStr = qm[3]!;
        const valNum = Number.parseFloat(valStr);
        if (!Number.isFinite(valNum)) return null;
        multipliers.push(valNum);
        grid.push(dirSymbol ? `${idx} ${dirSymbol} ${valStr}×` : `${idx} ${valStr}×`);
      }
    }

    const percentile = pctPart ? `top ${pctPart}%` : undefined;
    if (percentile) grid.push(percentile);

    return {
      summaryLabel: `${formatMultiplier(score)}×`,
      grid,
      metadata: {
        multipliers,
        percentile,
      },
    };
  },
  parse(rawText: string): ParsedScore | null {
    const text = normalizeShareText(rawText);
    const lines = text.split("\n").map((line) => line.trim()).filter(Boolean);
    if (lines.length === 0) return null;

    const headerMatch = lines[0]?.match(FERMI_HEADER_RE);
    if (!headerMatch) return null;

    const puzzleNumber = parseFormattedInt(headerMatch[1]!);
    const bodyLines = lines.slice(1);

    const questionLines: string[] = [];
    const multipliers: number[] = [];

    for (const line of bodyLines) {
      const qMatch = line.match(FERMI_QUESTION_RE);
      if (qMatch) {
        questionLines.push(line);
        const val = parseFormattedFloat(qMatch[3]!);
        if (Number.isFinite(val) && val > 0) multipliers.push(val);
      }
    }

    const summaryMatch = text.match(FERMI_SUMMARY_RE);
    if (!summaryMatch && questionLines.length === 0) return null;

    let score: number;
    if (summaryMatch) {
      score = parseFormattedFloat(summaryMatch[1]!);
    } else {
      const product = multipliers.reduce((acc, n) => acc * n, 1);
      score = Number(Math.pow(product, 1 / multipliers.length).toFixed(2));
    }

    if (!Number.isFinite(score)) return null;

    const rawTail = summaryMatch?.[2] ?? summaryMatch?.[3] ?? summaryMatch?.[4];
    const percentile =
      rawTail?.trim().replace(/^\((.+)\)$/, "$1").trim() || undefined;
    const grid = [...questionLines];
    if (percentile) grid.push(percentile);

    const base: NotationEncodeInput = {
      gameSlug: "fermi",
      puzzleNumber,
      puzzleDate: getPuzzleDateFromEpoch(FERMI_EPOCH, puzzleNumber),
      score,
      maxScore: 100,
      won: true,
      summaryLabel: `${formatMultiplier(score)}×`,
      grid,
      metadata: {
        multipliers,
        percentile,
      },
    };
    const notation = this.encodeNotation(base);
    if (!FERMI_NOTATION_RE.test(notation)) return null;

    return {
      ...base,
      notation,
      notationVersion: 1,
    };
  },
};
