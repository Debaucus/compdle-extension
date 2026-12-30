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

const ANGLE_HEADER_RE =
  /^#?Angle\s+#?((?:\d{1,3}(?:[,.'’ ]\d{3})+|\d+))\s+([1-4X])\/4(?:\s*[·•\-]\s*(made\s+it\s+in\s+(\d+)|not\s+made))?/im;
const ANGLE_ROW_RE = /^(⬆️|⬇️|🎉|⬆|⬇)\s*([🟩🟧🟨⬜⬛]{5})$/u;
const ANGLE_NOTATION_RE =
  /^a([1-4X])\/4:([UDS][GOYWB]{5}(?:\/[UDS][GOYWB]{5}){0,3})(?:;(r(\d+)|rx))?$/;

const ANGLE_EPOCH = "2022-06-21";

const ARROW_TO_ASCII: Record<string, string> = {
  "⬆️": "U",
  "⬆": "U",
  "⬇️": "D",
  "⬇": "D",
  "🎉": "S",
};

const ASCII_TO_ARROW: Record<string, string> = {
  U: "⬆️",
  D: "⬇️",
  S: "🎉",
};

const SQ_TO_ASCII: Record<string, string> = {
  "🟩": "G",
  "🟧": "O",
  "🟨": "Y",
  "⬜": "W",
  "⬛": "B",
};

const ASCII_TO_SQ: Record<string, string> = {
  G: "🟩",
  O: "🟧",
  Y: "🟨",
  W: "⬜",
  B: "⬛",
};

function encodeRow(row: string): string | null {
  const m = row.trim().match(ANGLE_ROW_RE);
  if (!m) return null;
  const arrow = ARROW_TO_ASCII[m[1]!];
  if (!arrow) return null;
  let sq = "";
  for (const ch of m[2]!) {
    const code = SQ_TO_ASCII[ch];
    if (!code) return null;
    sq += code;
  }
  return `${arrow}${sq}`;
}

function decodeRow(asciiRow: string): string | null {
  if (asciiRow.length !== 6) return null;
  const arrow = ASCII_TO_ARROW[asciiRow[0]!];
  if (!arrow) return null;
  let sq = "";
  for (const ch of asciiRow.slice(1)) {
    const emoji = ASCII_TO_SQ[ch];
    if (!emoji) return null;
    sq += emoji;
  }
  return `${arrow} ${sq}`;
}

export const angleGame: GameDefinition = {
  slug: "angle",
  name: "Angle",
  url: "https://angle.wtf/",
  accentColor: "#f97316",
  icon: "📐",
  description:
    "Estimate the daily angle in degrees within 4 guesses, plus an optional bonus round.",
  direction: "lower_better",
  maxScore: 4,
  epochDate: ANGLE_EPOCH,
  notationVersion: 1,
  encodeNotation(parsed: NotationEncodeInput): string {
    const encodedRows: string[] = [];
    for (const row of parsed.grid) {
      const code = encodeRow(row);
      if (!code) return "";
      encodedRows.push(code);
    }
    if (encodedRows.length === 0 || encodedRows.length > 4) return "";
    const rawScore = parsed.won
      ? `${Math.max(1, Math.min(4, Math.round(parsed.score)))}`
      : "X";
    const r2Attempts = parsed.metadata?.round2Attempts;
    const r2Failed = parsed.metadata?.round2Failed === true;
    const suffix =
      typeof r2Attempts === "number" && r2Attempts > 0
        ? `;r${Math.round(r2Attempts)}`
        : r2Failed
          ? ";rx"
          : "";
    return `a${rawScore}/4:${encodedRows.join("/")}${suffix}`;
  },
  decodeNotation(notation: string, version = 1): DecodedScore | null {
    if (version !== 1) return null;
    const match = notation.match(ANGLE_NOTATION_RE);
    if (!match) return null;

    const rawScore = match[1]!;
    const expectedRows =
      rawScore === "X" ? 4 : Number.parseInt(rawScore, 10);
    const asciiRows = match[2]!.split("/");
    if (asciiRows.length !== expectedRows) return null;

    const grid: string[] = [];
    for (const asciiRow of asciiRows) {
      const decoded = decodeRow(asciiRow);
      if (!decoded) return null;
      grid.push(decoded);
    }

    const metadata: Record<string, string | number | boolean> = {};
    if (match[3] === "rx") {
      metadata.round2Failed = true;
    } else if (match[4]) {
      metadata.round2Attempts = Number.parseInt(match[4], 10);
    }

    return {
      summaryLabel: `${rawScore}/4`,
      grid,
      metadata,
    };
  },
  parse(rawText: string): ParsedScore | null {
    const text = normalizeShareText(rawText);
    const headerMatch = text.match(ANGLE_HEADER_RE);
    if (!headerMatch) return null;

    const puzzleNumber = parseFormattedInt(headerMatch[1]!);
    if (puzzleNumber <= 0) return null;

    const rawAttempts = headerMatch[2]!.toUpperCase();
    const won = rawAttempts !== "X";
    const expectedRows = won ? Number.parseInt(rawAttempts, 10) : 4;

    const lines = text.split("\n").map((line) => line.trim()).filter(Boolean);
    const rows: string[] = [];
    for (const line of lines) {
      const m = stripEmojiVariationSelectors(line).match(ANGLE_ROW_RE);
      if (!m) continue;
      const arrow = ASCII_TO_ARROW[ARROW_TO_ASCII[m[1]!]!];
      if (!arrow) return null;
      rows.push(`${arrow} ${m[2]!}`);
    }

    if (rows.length !== expectedRows) return null;

    const metadata: Record<string, string | number | boolean> = {};
    if (headerMatch[4]) {
      const r2 = Number.parseInt(headerMatch[4], 10);
      if (Number.isFinite(r2) && r2 > 0) {
        metadata.round2Attempts = r2;
      }
    } else if (headerMatch[3] && /not\s+made/i.test(headerMatch[3])) {
      metadata.round2Failed = true;
    }

    const score = won ? expectedRows : 5;
    const puzzleDate = getPuzzleDateFromEpoch(ANGLE_EPOCH, puzzleNumber);
    const base: NotationEncodeInput = {
      gameSlug: "angle",
      puzzleNumber,
      puzzleDate,
      score,
      maxScore: 4,
      won,
      summaryLabel: won ? `${expectedRows}/4` : "X/4",
      grid: rows,
      metadata,
    };

    const notation = this.encodeNotation(base);
    if (!ANGLE_NOTATION_RE.test(notation)) return null;

    return {
      ...base,
      notation,
      notationVersion: 1,
    };
  },
};
