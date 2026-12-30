import { decodeTokenRows, encodeTokenRows } from "../../notation.js";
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

const AMOUNTLE_HEADER_RE =
  /^(?:⚔️?\s*)?Amountle\s+#((?:\d{1,3}(?:[,.'’ ]\d{3})+|\d+))(?:\s*\(([^)]+)\))?\s*[·•\-–—]\s*(.+)$/iu;
const AMOUNTLE_NON_DAILY_RE =
  /\b(?:rematch|over\/?under|overunder|streak|practice|fill|arcade|glance|match|jackpot|todays_jar)\b/i;
const AMOUNTLE_PTS_RE = /((?:\d{1,3}(?:[,.'’ ]\d{3})+|\d+))\s*pts\b/i;
const AMOUNTLE_STRIP_LINE_RE =
  /^([🎯🟢🟡🟠🔴\s]+?)(?:\s+((?:\d{1,3}(?:[,.'’ ]\d{3})+|\d+))\s*pts)?$/iu;
const AMOUNTLE_NOTATION_RE = /^m(\d{1,3}):([TGYOR]{0,12})$/;

const AMOUNTLE_EPOCH = "2025-12-31";

const AM_TO_ASCII: Record<string, string> = {
  "🎯": "T",
  "🟢": "G",
  "🟡": "Y",
  "🟠": "O",
  "🔴": "R",
};

const ASCII_TO_AM: Record<string, string> = {
  T: "🎯",
  G: "🟢",
  Y: "🟡",
  O: "🟠",
  R: "🔴",
};

function sanitizeStrip(raw: string): string {
  return raw.replace(/\uFE0F/g, "").replace(/[ \t]+/g, "");
}

export const amountleGame: GameDefinition = {
  slug: "amountle",
  name: "Amountle",
  url: "https://www.amountle.dev/",
  accentColor: "#1162d3",
  icon: "🫙",
  description:
    "Estimate how many objects fill 5 daily jars for up to 500 points.",
  direction: "higher_better",
  maxScore: 500,
  epochDate: AMOUNTLE_EPOCH,
  notationVersion: 1,
  encodeNotation(parsed: NotationEncodeInput): string {
    const points = Math.max(0, Math.min(500, Math.round(parsed.score)));
    const rawRow = parsed.grid[0];
    if (!rawRow) return `m${points}:`;
    const cleaned = sanitizeStrip(rawRow);
    const encoded = encodeTokenRows([cleaned], AM_TO_ASCII);
    if (!/^[TGYOR]{1,12}$/.test(encoded)) return "";
    return `m${points}:${encoded}`;
  },
  decodeNotation(notation: string, version = 1): DecodedScore | null {
    if (version !== 1) return null;
    const match = notation.match(AMOUNTLE_NOTATION_RE);
    if (!match) return null;

    const points = Number.parseInt(match[1]!, 10);
    if (points < 0 || points > 500) return null;

    const tokens = match[2]!;
    let grid: string[] = [];
    if (tokens.length > 0) {
      const decoded = decodeTokenRows(tokens, ASCII_TO_AM);
      if (!decoded || decoded.length !== 1) return null;
      grid = decoded;
    }

    return {
      summaryLabel: `${points} pts`,
      grid,
      metadata: { points },
    };
  },
  parse(rawText: string): ParsedScore | null {
    const text = normalizeShareText(rawText);
    const lines = text.split("\n").map((line) => line.trim()).filter(Boolean);
    if (lines.length === 0) return null;

    let headerLine: string | null = null;
    let headerMatch: RegExpMatchArray | null = null;
    for (const line of lines) {
      const m = line.match(AMOUNTLE_HEADER_RE);
      if (m) {
        headerLine = line;
        headerMatch = m;
        break;
      }
    }
    if (!headerLine || !headerMatch) return null;
    if (AMOUNTLE_NON_DAILY_RE.test(headerLine)) return null;

    const puzzleNumber = parseFormattedInt(headerMatch[1]!);
    if (puzzleNumber <= 0) return null;

    const headerPtsMatch = headerMatch[3]!.match(AMOUNTLE_PTS_RE);
    let points = headerPtsMatch ? parseFormattedInt(headerPtsMatch[1]!) : null;

    let emojiStrip: string | null = null;
    for (const line of lines) {
      if (line === headerLine) continue;
      const sm = line.match(AMOUNTLE_STRIP_LINE_RE);
      if (!sm) continue;
      const cleaned = sanitizeStrip(sm[1]!);
      const ascii = encodeTokenRows([cleaned], AM_TO_ASCII);
      if (/^[TGYOR]{1,12}$/.test(ascii)) {
        emojiStrip = cleaned;
        if (points === null && sm[2]) {
          points = parseFormattedInt(sm[2]);
        }
        break;
      }
    }

    if (points === null || points < 0 || points > 500) return null;

    const puzzleDate = getPuzzleDateFromEpoch(AMOUNTLE_EPOCH, puzzleNumber);
    const grid = emojiStrip ? [emojiStrip] : [];

    const base: NotationEncodeInput = {
      gameSlug: "amountle",
      puzzleNumber,
      puzzleDate,
      score: points,
      maxScore: 500,
      won: points > 0,
      summaryLabel: `${points} pts`,
      grid,
      metadata: { points },
    };

    const notation = this.encodeNotation(base);
    if (!AMOUNTLE_NOTATION_RE.test(notation)) return null;

    return {
      ...base,
      notation,
      notationVersion: 1,
    };
  },
};
