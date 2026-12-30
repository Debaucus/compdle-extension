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

// radiordle.org chunk 9134ac: t = new Date("2025-12-29T00:00:00-05:00"), a = o + 1 (#1 = 2025-12-29)
const EPOCH = "2025-12-28";

const HEADER_RE =
  /^🩻\s*Radiordle\s+(?:Archive\s+)?Day\s+((?:\d{1,3}(?:[,.'’ ]\d{3})+|\d+))\s+([1-5X])\/5\s*$/imu;
const ROW_RE = /^((?:(?:🟩|🟨|🟥|⬛)\uFE0F?){5})\s*$/mu;
const NOTATION_RE = /^rad([1-5X])\/5:([GYRB]{5})$/;

const EMOJI_TO_ASCII: Record<string, string> = {
  "🟩": "G",
  "🟨": "Y",
  "🟥": "R",
  "⬛": "B",
};
const ASCII_TO_EMOJI: Record<string, string> = {
  G: "🟩",
  Y: "🟨",
  R: "🟥",
  B: "⬛",
};

function toAscii(raw: string): string {
  return [...raw.replace(/\uFE0F/g, "")]
    .map((ch) => EMOJI_TO_ASCII[ch] ?? "")
    .join("");
}

export const radiordleGame: GameDefinition = {
  slug: "radiordle",
  name: "Radiordle",
  url: "https://www.radiordle.org/",
  accentColor: "#06b6d4",
  icon: "🩻",
  description:
    "Identify the daily medical imaging diagnosis from X-rays and scans in five guesses.",
  direction: "lower_better",
  maxScore: 5,
  epochDate: EPOCH,
  resetUtcHour: 5,
  notationVersion: 1,
  encodeNotation(parsed: NotationEncodeInput): string {
    const ascii = toAscii((parsed.grid[0] ?? "").trim());
    if (ascii.length !== 5) return "";
    const tag = parsed.won ? String(Math.round(parsed.score)) : "X";
    if (!/^[1-5X]$/.test(tag)) return "";
    return `rad${tag}/5:${ascii}`;
  },
  decodeNotation(notation: string, version = 1): DecodedScore | null {
    if (version !== 1) return null;
    const m = notation.match(NOTATION_RE);
    if (!m) return null;
    const won = m[1] !== "X";
    const guesses = won ? Number.parseInt(m[1]!, 10) : 6;
    const emoji = [...m[2]!].map((ch) => ASCII_TO_EMOJI[ch] ?? "").join("");
    return {
      summaryLabel: `${m[1]}/5`,
      grid: [emoji],
      metadata: { won, guesses },
    };
  },
  parse(rawText: string): ParsedScore | null {
    const text = normalizeShareText(rawText);
    const hm = text.match(HEADER_RE);
    const rm = text.match(ROW_RE);
    if (!hm || !rm) return null;

    const puzzleNumber = parseFormattedInt(hm[1]!);
    if (!Number.isFinite(puzzleNumber) || puzzleNumber <= 0) return null;
    const won = hm[2] !== "X";
    const score = won ? Number.parseInt(hm[2]!, 10) : 6;

    const ascii = toAscii(rm[1]!);
    if (ascii.length !== 5) return null;
    const canonicalEmoji = [...ascii]
      .map((ch) => ASCII_TO_EMOJI[ch] ?? "")
      .join("");

    const base: NotationEncodeInput = {
      gameSlug: "radiordle",
      puzzleNumber,
      puzzleDate: getPuzzleDateFromEpoch(EPOCH, puzzleNumber),
      score,
      maxScore: 5,
      won,
      summaryLabel: `${hm[2]}/5`,
      grid: [canonicalEmoji],
      metadata: { won, guesses: score },
    };
    const notation = this.encodeNotation(base);
    if (!NOTATION_RE.test(notation)) return null;
    return { ...base, notation, notationVersion: 1 };
  },
};
