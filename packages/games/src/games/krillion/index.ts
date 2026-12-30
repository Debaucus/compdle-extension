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

const KRILLION_UNLIMITED_RE = /^Krillion\s+(?:Shuffle\b|∞)/i;
const KRILLION_HEADER_RE =
  /^Krillion(?:\s+(?:Daily\s+)?Dive)?\s*#?((?:\d{1,3}(?:[,.'’]\d{3})+|\d{1,3}(?: \d{3})+(?!\s*(?:m|meters?|pts?|points?|\/)\b)|\d+))/i;
const DEPTH_RE =
  /((?:\d{1,3}(?:[,.'’ ]\d{3})+|\d+))\s*(?:m\b|meters?\b|\/\s*7[,.'’ ]?000\s*m?)/i;
const BARE_SCORE_RE =
  /^(?:Score:\s*)?((?:\d{1,3}(?:[,.'’ ]\d{3})+|\d+))(?:\s*(?:pts?|points?))?$/i;
export const KRILLION_ROW_RE =
  /^(?:[\p{Extended_Pictographic}⬜🟩🟦🟪🟥⬛🤡]\uFE0F?){5,10}$/u;
const KRILLION_NOTATION_RE =
  /^([mp])(\d+)\/(\d+)(?::((?:[A-Z]|\.u[0-9a-f_]+\.)+(?:\/(?:[A-Z]|\.u[0-9a-f_]+\.)+)*))?$/;
// Dive #1 launched on 2026-07-16, so puzzle #0 epoch is 2026-07-15
const KRILLION_EPOCH = "2026-07-15";

const TIER_DEPTH_FALLBACK: Record<string, number> = {
  "⬜": 200,
  "🟩": 400,
  "🟦": 600,
  "🟪": 800,
  "🟥": 1000,
  "🤡": 0,
  "⬛": 0,
};

const KRILLION_TO_ASCII: Record<string, string> = {
  "⬜": "W",
  "🟩": "G",
  "🟦": "B",
  "🟪": "P",
  "🟥": "R",
  "⬛": "K",
  "🤡": "C",
  "🦑": "Q",
  "🫧": "U",
  "🦐": "S",
  "🐙": "O",
  "🐟": "F",
};

const ASCII_TO_KRILLION: Record<string, string> = Object.fromEntries(
  Object.entries(KRILLION_TO_ASCII).map(([k, v]) => [v, k]),
);

function splitGraphemes(row: string): string[] {
  if (typeof Intl !== "undefined" && "Segmenter" in Intl) {
    const seg = new Intl.Segmenter("en", { granularity: "grapheme" });
    return Array.from(seg.segment(row), (s) => s.segment);
  }
  return Array.from(row);
}

function encodeGrapheme(grapheme: string): string {
  const mapped = KRILLION_TO_ASCII[grapheme];
  if (mapped) return mapped;
  const cps: string[] = [];
  for (const ch of grapheme) {
    const cp = ch.codePointAt(0);
    if (cp !== undefined) cps.push(cp.toString(16));
  }
  return `.u${cps.join("_")}.`;
}

function decodeRow(encodedRow: string): string | null {
  const tokens = encodedRow.match(/\.u[0-9a-f_]+\.|[A-Z]/g);
  if (!tokens || tokens.join("") !== encodedRow) return null;
  let out = "";
  for (const token of tokens) {
    if (token.startsWith(".u")) {
      const hexes = token.slice(2, -1).split("_");
      const cps = hexes.map((h) => Number.parseInt(h, 16));
      if (cps.some((cp) => !Number.isFinite(cp))) return null;
      out += String.fromCodePoint(...cps);
    } else {
      const emoji = ASCII_TO_KRILLION[token];
      if (!emoji) return null;
      out += emoji;
    }
  }
  return out;
}

export const krillionGame: GameDefinition = {
  slug: "krillion",
  name: "Krillion",
  url: "https://krillion.io",
  accentColor: "#0ea5e9",
  icon: "🦐",
  description: "Dive deeper with obscure answers in this daily rarity trivia game.",
  direction: "higher_better",
  maxScore: 700,
  epochDate: KRILLION_EPOCH,
  notationVersion: 1,
  resetUtcHour: 5,
  encodeNotation(parsed: NotationEncodeInput): string {
    const isPoints = typeof parsed.metadata.points === "number";
    const mode = isPoints ? "p" : "m";
    const rows = parsed.grid
      .map((row) => splitGraphemes(row).map(encodeGrapheme).join(""))
      .filter(Boolean)
      .join("/");
    return rows
      ? `${mode}${parsed.score}/${parsed.maxScore}:${rows}`
      : `${mode}${parsed.score}/${parsed.maxScore}`;
  },
  decodeNotation(notation: string, version = 1): DecodedScore | null {
    if (version !== 1) return null;
    const match = notation.match(KRILLION_NOTATION_RE);
    if (!match) return null;
    const mode = match[1]!;
    const score = Number.parseInt(match[2]!, 10);
    const gridPart = match[4];
    const grid: string[] = [];
    if (gridPart) {
      for (const r of gridPart.split("/")) {
        const decoded = decodeRow(r);
        if (!decoded) return null;
        grid.push(decoded);
      }
    }
    const tiers = grid[0] ? splitGraphemes(grid[0]) : [];
    const summaryLabel =
      mode === "p"
        ? `${score.toLocaleString("en-US")} pts`
        : `${score.toLocaleString("en-US")}m`;

    return {
      summaryLabel,
      grid,
      metadata: {
        depthMeters: mode === "m" ? score : undefined,
        points: mode === "p" ? score : undefined,
        tiers,
      },
    };
  },
  parse(rawText: string): ParsedScore | null {
    const text = normalizeShareText(rawText);
    const lines = text.split("\n").map((line) => line.trim()).filter(Boolean);
    if (lines.length === 0) return null;

    if (KRILLION_UNLIMITED_RE.test(lines[0]!)) return null;
    const headerMatch = lines[0]?.match(KRILLION_HEADER_RE);
    if (!headerMatch) return null;

    const puzzleNumber = parseFormattedInt(headerMatch[1]!);
    const headerTail = lines[0]!
      .slice(headerMatch[0].length)
      .replace(/🦐/gu, " ")
      .replace(/https?:\/\/\S+/gi, " ")
      .trim();
    const inlineTokens = headerTail ? headerTail.split(/\s+/).filter(Boolean) : [];
    const bodyLines = [...inlineTokens, ...lines.slice(1)];
    const grid = bodyLines.filter((line) => KRILLION_ROW_RE.test(line));

    const depthMatch = [headerTail, ...lines.slice(1)]
      .filter(Boolean)
      .join("\n")
      .match(DEPTH_RE);
    const bareScoreLine = bodyLines.find(
      (line) => !KRILLION_ROW_RE.test(line) && BARE_SCORE_RE.test(line),
    );
    const bareScoreMatch = bareScoreLine?.match(BARE_SCORE_RE);

    if (grid.length === 0 && !depthMatch && !bareScoreMatch) return null;

    const tiers = grid[0] ? splitGraphemes(grid[0]) : [];
    const fallbackDepth = tiers.reduce(
      (sum, emoji) => sum + (TIER_DEPTH_FALLBACK[emoji] ?? 0),
      0,
    );

    let score: number;
    let maxScore: number;
    let summaryLabel: string;

    if (depthMatch) {
      score = parseFormattedInt(depthMatch[1]!);
      maxScore = 7000;
      summaryLabel = `${score.toLocaleString("en-US")}m`;
    } else if (bareScoreMatch) {
      score = parseFormattedInt(bareScoreMatch[1]!);
      maxScore = score > 700 ? 7000 : 700;
      summaryLabel = `${score.toLocaleString("en-US")} pts`;
    } else {
      score = fallbackDepth;
      maxScore = 7000;
      summaryLabel = `${score.toLocaleString("en-US")}m`;
    }

    const won = score > 0;
    const base: NotationEncodeInput = {
      gameSlug: "krillion",
      puzzleNumber,
      puzzleDate: getPuzzleDateFromEpoch(KRILLION_EPOCH, puzzleNumber),
      score,
      maxScore,
      won,
      summaryLabel,
      grid,
      metadata: {
        depthMeters: depthMatch ? score : undefined,
        points: bareScoreMatch ? score : undefined,
        tiers,
      },
    };
    const notation = this.encodeNotation(base);
    if (!KRILLION_NOTATION_RE.test(notation)) return null;

    return {
      ...base,
      notation,
      notationVersion: 1,
    };
  },
};
