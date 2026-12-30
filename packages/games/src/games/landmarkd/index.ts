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

// Bundle uses new Date("2026-01-28") as puzzle #1 start date, so #0 epoch is 2026-01-27
const LANDMARKD_EPOCH = "2026-01-27";

const HEADER_RE = /^(?:🏛️?\s*)?Landmarkd\s+#((?:\d{1,3}(?:[,.'’ ]\d{3})+|\d+))\b/imu;
const SCORE_RE = /^([1-5X])\/5\s*[•·-]\s*(?:⏱️?\s*)?(\d+:\d{2}(?::\d{2})?)\b/imu;
const ROW_RE = /^((?:🟥|🟩|⬜){5})\s*$/mu;
const NOTATION_RE = /^ld([1-5X])\/5:t(\d+):([RGW]{5})$/;

const EMOJI_TO_ASCII: Record<string, string> = { "🟥": "R", "🟩": "G", "⬜": "W" };
const ASCII_TO_EMOJI: Record<string, string> = { R: "🟥", G: "🟩", W: "⬜" };

function parseTimeToSec(str: string): number {
  const parts = str.split(":").map((n) => Number.parseInt(n, 10));
  if (parts.length === 3) return parts[0]! * 3600 + parts[1]! * 60 + parts[2]!;
  return parts[0]! * 60 + parts[1]!;
}

function formatSec(sec: number): string {
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  const s = sec % 60;
  return h > 0
    ? `${h}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`
    : `${m}:${String(s).padStart(2, "0")}`;
}

export const landmarkdGame: GameDefinition = {
  slug: "landmarkd",
  name: "Landmarkd",
  url: "https://www.landmarkdgame.com/",
  accentColor: "#b45309",
  icon: "🏛️",
  description:
    "Identify famous world landmarks in 5 guesses against the clock: by Blaise Rettig.",
  direction: "lower_better",
  maxScore: 5,
  epochDate: LANDMARKD_EPOCH,
  notationVersion: 1,
  encodeNotation(parsed: NotationEncodeInput): string {
    const ascii = [...(parsed.grid[0] ?? "")].map((ch) => EMOJI_TO_ASCII[ch] ?? "").join("");
    if (ascii.length !== 5) return "";
    const tag = parsed.won ? String(Math.round(parsed.score)) : "X";
    const sec = Math.max(0, Math.round(Number(parsed.metadata?.seconds ?? 0)));
    if (!/^[1-5X]$/.test(tag)) return "";
    return `ld${tag}/5:t${sec}:${ascii}`;
  },
  decodeNotation(notation: string, version = 1): DecodedScore | null {
    if (version !== 1) return null;
    const m = notation.match(NOTATION_RE);
    if (!m) return null;
    const won = m[1] !== "X";
    const seconds = Number.parseInt(m[2]!, 10);
    const emoji = [...m[3]!].map((ch) => ASCII_TO_EMOJI[ch] ?? "").join("");
    return {
      summaryLabel: `${m[1]}/5 · ${formatSec(seconds)}`,
      grid: [emoji],
      metadata: { won, guesses: won ? Number.parseInt(m[1]!, 10) : 6, seconds },
    };
  },
  parse(rawText: string): ParsedScore | null {
    const text = normalizeShareText(rawText);
    const hm = text.match(HEADER_RE);
    const sm = text.match(SCORE_RE);
    const rm = stripEmojiVariationSelectors(text).match(ROW_RE);
    if (!hm || !sm || !rm) return null;
    const puzzleNumber = parseFormattedInt(hm[1]!);
    if (!Number.isFinite(puzzleNumber) || puzzleNumber <= 0) return null;
    const won = sm[1] !== "X";
    const score = won ? Number.parseInt(sm[1]!, 10) : 6;
    const seconds = parseTimeToSec(sm[2]!);
    const emojiRow = rm[1]!;

    const base: NotationEncodeInput = {
      gameSlug: "landmarkd",
      puzzleNumber,
      puzzleDate: getPuzzleDateFromEpoch(LANDMARKD_EPOCH, puzzleNumber),
      score,
      maxScore: 5,
      won,
      summaryLabel: `${sm[1]}/5 · ${formatSec(seconds)}`,
      grid: [emojiRow],
      metadata: { won, guesses: score, seconds },
    };
    const notation = this.encodeNotation(base);
    if (!NOTATION_RE.test(notation)) return null;
    return { ...base, notation, notationVersion: 1 };
  },
};
