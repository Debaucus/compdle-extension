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

// Verified against live patchdle.com/archive/1 (2026-06-09) and /archive/2 (2026-06-10)
const PATCHDLE_EPOCH = "2026-06-08";

const HEADER_RE = /^Patchdle\s+#((?:\d{1,3}(?:[,.'’ ]\d{3})+|\d+))\s+([1-6X])\/6\s*$/im;
const ROW_RE = /^(?:🟩|🟨|🟥|⬜|⬛){1,6}$/u;
const NOTATION_RE = /^ptc([1-6X])([a]?):([GYRW]{1,6})$/;

const EMOJI_TO_ASCII: Record<string, string> = {
  "🟩": "G",
  "🟨": "Y",
  "🟥": "R",
  "⬜": "W",
  "⬛": "W",
};

const ASCII_TO_EMOJI: Record<string, string> = {
  G: "🟩",
  Y: "🟨",
  R: "🟥",
  W: "⬜",
};

function rowToAscii(line: string): string {
  return [...line.replace(/\uFE0F/g, "")]
    .map((ch) => EMOJI_TO_ASCII[ch] ?? "")
    .join("");
}

function asciiToRow(code: string): string {
  return [...code].map((ch) => ASCII_TO_EMOJI[ch] ?? "").join("");
}

export const patchdleGame: GameDefinition = {
  slug: "patchdle",
  name: "Patchdle",
  url: "https://patchdle.com/",
  accentColor: "#e0552b",
  icon: "🩹",
  description:
    "Guess the daily video game from its Steam patch notes in up to 6 tries.",
  direction: "lower_better",
  maxScore: 6,
  epochDate: PATCHDLE_EPOCH,
  notationVersion: 1,
  encodeNotation(parsed: NotationEncodeInput): string {
    const rawRow = parsed.grid?.[0] ?? "";
    const ascii = rowToAscii(rawRow);
    if (!ascii || ascii.length > 6) return "";
    const tag = parsed.won ? String(Math.round(parsed.score)) : "X";
    const arch = parsed.metadata?.archive === true ? "a" : "";
    return `ptc${tag}${arch}:${ascii}`;
  },
  decodeNotation(notation: string, version = 1): DecodedScore | null {
    if (version !== 1) return null;
    const m = notation.match(NOTATION_RE);
    if (!m) return null;
    const won = m[1] !== "X";
    const archive = m[2] === "a";
    const row = m[3]!;
    return {
      summaryLabel: won ? `${m[1]}/6` : "X/6",
      grid: [asciiToRow(row)],
      metadata: { won, archive },
    };
  },
  parse(rawText: string): ParsedScore | null {
    const text = normalizeShareText(rawText);
    const hm = text.match(HEADER_RE);
    if (!hm) return null;

    const puzzleNumber = parseFormattedInt(hm[1]!);
    if (!Number.isFinite(puzzleNumber) || puzzleNumber < 1) return null;
    const puzzleDate = getPuzzleDateFromEpoch(PATCHDLE_EPOCH, puzzleNumber);
    const won = hm[2]!.toUpperCase() !== "X";

    const lines = text.split("\n").map((l) => l.trim()).filter(Boolean);
    const rowLine = lines.find((l) => ROW_RE.test(l));
    if (!rowLine) return null;

    const ascii = rowToAscii(rowLine);
    if (!ascii || ascii.length > 6) return null;

    const score = won ? Number.parseInt(hm[2]!, 10) : 7;
    const archive = /patchdle\.com\/archive\/\d+/i.test(text);

    const base: NotationEncodeInput = {
      gameSlug: "patchdle",
      puzzleNumber,
      puzzleDate,
      score,
      maxScore: 6,
      won,
      summaryLabel: won ? `${score}/6` : "X/6",
      grid: [asciiToRow(ascii)],
      metadata: { won, archive },
    };
    const notation = this.encodeNotation(base);
    if (!NOTATION_RE.test(notation)) return null;
    return { ...base, notation, notationVersion: 1 };
  },
};
