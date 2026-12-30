import {
  normalizeShareText,
  parseDateFromText,
} from "../../normalize.js";
import type {
  DecodedScore,
  GameDefinition,
  NotationEncodeInput,
  ParsedScore,
} from "../../types.js";

const HEADER_RE = /^Daily\s+Salami\s*·\s*(.+?)\s*$/imu;
const WIN_RE = /^Solved\s+on\s+turn\s+(\d+)\/(\d+)\s*$/im;
const LOSS_RE = /^Out\s+of\s+turns\s*-\s*(\d+)\/(\d+)\s*$/im;
const ROW_RE = /^((?:(?:🟩|🟥|⬜)\uFE0F?){1,6})\s*$/mu;
const NOTATION_RE = /^slm([1-6X])\/([1-6]):([GRW]{1,6})$/;

const EMOJI_TO_ASCII: Record<string, string> = {
  "🟩": "G",
  "🟥": "R",
  "⬜": "W",
};
const ASCII_TO_EMOJI: Record<string, string> = {
  G: "🟩",
  R: "🟥",
  W: "⬜",
};

function toAscii(raw: string): string {
  return [...raw.replace(/\uFE0F/g, "")]
    .map((ch) => EMOJI_TO_ASCII[ch] ?? "")
    .join("");
}

function formatShortDate(iso: string): string {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(Date.UTC(y!, m! - 1, d!)).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  });
}

export const dailysalamiGame: GameDefinition = {
  slug: "dailysalami",
  name: "Daily Salami",
  url: "https://dailysalami.com/",
  accentColor: "#e11d48",
  icon: "🍕",
  description:
    "Slice and assemble the daily 3D salami geometry puzzle within four turns.",
  direction: "lower_better",
  maxScore: 4,
  epochDate: "2026-01-01",
  notationVersion: 1,
  encodeNotation(parsed: NotationEncodeInput): string {
    const maxScore = Math.max(1, Math.min(6, Math.round(parsed.maxScore || 4)));
    const ascii = toAscii((parsed.grid[0] ?? "").trim());
    if (!ascii || ascii.length > 6) return "";
    const tag = parsed.won ? String(Math.round(parsed.score)) : "X";
    if (!/^[1-6X]$/.test(tag)) return "";
    return `slm${tag}/${maxScore}:${ascii}`;
  },
  decodeNotation(notation: string, version = 1): DecodedScore | null {
    if (version !== 1) return null;
    const m = notation.match(NOTATION_RE);
    if (!m) return null;
    const won = m[1] !== "X";
    const maxScore = Number.parseInt(m[2]!, 10);
    const turns = won ? Number.parseInt(m[1]!, 10) : maxScore + 1;
    const emoji = [...m[3]!].map((ch) => ASCII_TO_EMOJI[ch] ?? "").join("");
    return {
      summaryLabel: `${m[1]}/${maxScore}`,
      grid: [emoji],
      metadata: { won, turns, maxScore },
    };
  },
  parse(rawText: string): ParsedScore | null {
    const text = normalizeShareText(rawText);
    const hm = text.match(HEADER_RE);
    const rm = text.match(ROW_RE);
    if (!hm || !rm) return null;

    const puzzleDate = parseDateFromText(hm[1]!);
    if (!puzzleDate) return null;
    const puzzleNumber = Number.parseInt(puzzleDate.replace(/-/g, ""), 10);

    const wm = text.match(WIN_RE);
    const lm = text.match(LOSS_RE);
    if (!wm && !lm) return null;

    const won = Boolean(wm);
    const maxScore = Number.parseInt((wm ?? lm)![2]!, 10);
    const score = won ? Number.parseInt(wm![1]!, 10) : maxScore + 1;
    const ascii = toAscii(rm[1]!);
    if (!ascii || ascii.length > 6) return null;
    const canonicalEmoji = [...ascii]
      .map((ch) => ASCII_TO_EMOJI[ch] ?? "")
      .join("");

    const base: NotationEncodeInput = {
      gameSlug: "dailysalami",
      puzzleNumber,
      puzzleDate,
      score,
      maxScore,
      won,
      summaryLabel: won ? `${score}/${maxScore}` : `X/${maxScore}`,
      grid: [canonicalEmoji],
      metadata: { won, turns: score, maxScore },
    };
    const notation = this.encodeNotation(base);
    if (!NOTATION_RE.test(notation)) return null;
    return { ...base, notation, notationVersion: 1 };
  },
};

export { formatShortDate as formatDailySalamiDate };
