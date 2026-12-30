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

// tuneguessr.net bundle: xs = "2026-02-11" (#1), reset UTC-5 (300 min offset)
const EPOCH = "2026-02-10";

const HEADER_RE = /^🎵\s*TuneGuessr\s+#((?:\d{1,3}(?:[,.'’ ]\d{3})+|\d+))\s+([1-5X])\/5\s*$/imu;
const ROW_RE = /^(?:(🟩|🟨|🟧|🟥)\s*(\S+)|(⬜))\s*$/u;
const NOTATION_RE = /^tng([1-5X])\/5:([GYORW][A-Z0-9]{0,2}(?:\/[GYORW][A-Z0-9]{0,2}){0,4})$/;

const EMOJI_TO_COLOR: Record<string, string> = {
  "🟩": "G",
  "🟨": "Y",
  "🟧": "O",
  "🟥": "R",
  "⬜": "W",
};
const COLOR_TO_EMOJI: Record<string, string> = {
  G: "🟩",
  Y: "🟨",
  O: "🟧",
  R: "🟥",
  W: "⬜",
};
const DIR_TO_CODE: Record<string, string> = {
  "🎯": "T",
  "⬆️": "N",
  "⬆": "N",
  "↗️": "NE",
  "↗": "NE",
  "➡️": "E",
  "➡": "E",
  "↘️": "SE",
  "↘": "SE",
  "⬇️": "S",
  "⬇": "S",
  "↙️": "SW",
  "↙": "SW",
  "⬅️": "W",
  "⬅": "W",
  "↖️": "NW",
  "↖": "NW",
};
const CODE_TO_DIR: Record<string, string> = {
  T: "🎯",
  N: "⬆️",
  NE: "↗️",
  E: "➡️",
  SE: "↘️",
  S: "⬇️",
  SW: "↙️",
  W: "⬅️",
  NW: "↖️",
};

function encodeRow(row: string): string {
  const trimmed = row.trim();
  if (trimmed === "⬜") return "W";
  const m = trimmed.match(/^(🟩|🟨|🟧|🟥)\s*(\S+)$/u);
  if (!m) return "";
  const c = EMOJI_TO_COLOR[m[1]!] ?? "";
  const d = DIR_TO_CODE[m[2]!] ?? DIR_TO_CODE[m[2]!.replace(/\uFE0F/g, "")] ?? "T";
  return `${c}${d}`;
}

function decodeRow(token: string): string {
  if (token === "W") return "⬜";
  const c = COLOR_TO_EMOJI[token[0]!] ?? "⬜";
  const d = CODE_TO_DIR[token.slice(1)] ?? "🎯";
  return `${c} ${d}`;
}

export const tuneguessrGame: GameDefinition = {
  slug: "tuneguessr",
  name: "TuneGuessr",
  url: "https://www.tuneguessr.net/",
  accentColor: "#0ea5e9",
  icon: "🎵",
  description:
    "Listen to today's mystery song and guess which country it comes from in five tries.",
  direction: "lower_better",
  maxScore: 5,
  epochDate: EPOCH,
  resetUtcHour: 5,
  notationVersion: 1,
  encodeNotation(parsed: NotationEncodeInput): string {
    const tag = parsed.won ? String(Math.round(parsed.score)) : "X";
    if (!/^[1-5X]$/.test(tag)) return "";
    const tokens = parsed.grid.map(encodeRow).filter(Boolean);
    if (tokens.length === 0 || tokens.length > 5) return "";
    return `tng${tag}/5:${tokens.join("/")}`;
  },
  decodeNotation(notation: string, version = 1): DecodedScore | null {
    if (version !== 1) return null;
    const m = notation.match(NOTATION_RE);
    if (!m) return null;
    const won = m[1] !== "X";
    const guesses = won ? Number.parseInt(m[1]!, 10) : 6;
    const rows = m[2]!.split("/").map(decodeRow);
    return {
      summaryLabel: `${m[1]}/5`,
      grid: rows,
      metadata: { won, guesses },
    };
  },
  parse(rawText: string): ParsedScore | null {
    const text = normalizeShareText(rawText);
    const hm = text.match(HEADER_RE);
    if (!hm) return null;

    const puzzleNumber = parseFormattedInt(hm[1]!);
    if (!Number.isFinite(puzzleNumber) || puzzleNumber <= 0) return null;
    const won = hm[2] !== "X";
    const score = won ? Number.parseInt(hm[2]!, 10) : 6;

    const gridLines = text
      .split("\n")
      .map((l) => l.trim())
      .filter((l) => ROW_RE.test(l));
    if (gridLines.length === 0 || gridLines.length > 5) return null;

    const base: NotationEncodeInput = {
      gameSlug: "tuneguessr",
      puzzleNumber,
      puzzleDate: getPuzzleDateFromEpoch(EPOCH, puzzleNumber),
      score,
      maxScore: 5,
      won,
      summaryLabel: `${hm[2]}/5`,
      grid: gridLines,
      metadata: { won, guesses: score },
    };
    const notation = this.encodeNotation(base);
    if (!NOTATION_RE.test(notation)) return null;
    return { ...base, notation, notationVersion: 1 };
  },
};
