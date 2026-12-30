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

// Today (2026-12-23) is #225 -> puzzle #0 epoch is 2026-05-12, #1 launched 2026-05-13
const PUTTDAY_EPOCH = "2026-05-12";

const PUTTDAY_HEADER_RE =
  /^putt\.day\s+#((?:\d{1,3}(?:[,.'’ ]\d{3})+|\d+))\s*⛳\s*(\d{1,3})\s*\/\s*(\d{1,2})\b([^\n]*)/im;
const PUTTDAY_DOT_LINE_RE = /^((?:🟢|🟡|🔴|⚪)+)(?:\s*\+(\d+))?$/u;
const PUTTDAY_NOTATION_RE = /^pd(\d{1,3})\/(\d{1,2})(?::([gyrw]{1,20})(?:\+(\d{1,3}))?)?$/;

const EMOJI_TO_CODE: Record<string, string> = {
  "🟢": "g",
  "🟡": "y",
  "🔴": "r",
  "⚪": "w",
};

const CODE_TO_EMOJI: Record<string, string> = {
  g: "🟢",
  y: "🟡",
  r: "🔴",
  w: "⚪",
};

function labelForScore(strokes: number, par: number): string {
  if (strokes === 1) return "Hole-in-one!";
  const diff = strokes - par;
  if (diff <= -3) return "Albatross";
  if (diff === -2) return "Eagle";
  if (diff === -1) return "Birdie";
  if (diff === 0) return "Par";
  if (diff === 1) return "Bogey";
  if (diff === 2) return "Double bogey";
  return `+${diff}`;
}

export const puttdayGame: GameDefinition = {
  slug: "puttday",
  name: "putt.day",
  url: "https://putt.day/play",
  accentColor: "#16a34a",
  icon: "🏌️",
  description:
    "Play one daily 3D mini golf hole - same course for everyone, lowest stroke count wins.",
  direction: "lower_better",
  maxScore: 20,
  epochDate: PUTTDAY_EPOCH,
  resetUtcHour: 8,
  notationVersion: 1,
  encodeNotation(parsed: NotationEncodeInput): string {
    const strokes = Math.round(parsed.score);
    const par =
      typeof parsed.metadata?.par === "number"
        ? Math.round(parsed.metadata.par)
        : 3;
    if (
      !Number.isFinite(strokes) ||
      strokes < 1 ||
      strokes > 999 ||
      !Number.isFinite(par) ||
      par < 1 ||
      par > 20
    ) {
      return "";
    }
    const codes =
      typeof parsed.metadata?.dots === "string"
        ? parsed.metadata.dots.replace(/[^gyrw]/g, "").slice(0, 20)
        : "";
    const extra =
      typeof parsed.metadata?.extraShots === "number" &&
      parsed.metadata.extraShots > 0
        ? `+${Math.round(parsed.metadata.extraShots)}`
        : "";
    return codes ? `pd${strokes}/${par}:${codes}${extra}` : `pd${strokes}/${par}`;
  },
  decodeNotation(notation: string, version = 1): DecodedScore | null {
    if (version !== 1) return null;
    const match = notation.match(PUTTDAY_NOTATION_RE);
    if (!match) return null;
    const strokes = Number.parseInt(match[1]!, 10);
    const par = Number.parseInt(match[2]!, 10);
    if (
      !Number.isFinite(strokes) ||
      strokes < 1 ||
      strokes > 999 ||
      !Number.isFinite(par) ||
      par < 1 ||
      par > 20
    ) {
      return null;
    }
    const codes = match[3] ?? "";
    const extraShots = match[4] ? Number.parseInt(match[4], 10) : 0;
    const label = labelForScore(strokes, par);
    const grid: string[] = [];
    if (codes) {
      const emojis = [...codes].map((c) => CODE_TO_EMOJI[c] ?? "⚪").join("");
      grid.push(extraShots > 0 ? `${emojis} +${extraShots}` : emojis);
    }
    return {
      summaryLabel: `${strokes}/${par} ${label}`,
      grid,
      metadata: {
        strokes,
        par,
        label,
        ...(codes ? { dots: codes } : {}),
        ...(extraShots > 0 ? { extraShots } : {}),
      },
    };
  },
  parse(rawText: string): ParsedScore | null {
    const text = normalizeShareText(rawText);
    const headerMatch = text.match(PUTTDAY_HEADER_RE);
    if (!headerMatch) return null;

    const puzzleNumber = parseFormattedInt(headerMatch[1]!);
    const strokes = Number.parseInt(headerMatch[2]!, 10);
    const par = Number.parseInt(headerMatch[3]!, 10);
    if (
      !Number.isFinite(puzzleNumber) ||
      puzzleNumber <= 0 ||
      !Number.isFinite(strokes) ||
      strokes < 1 ||
      strokes > 999 ||
      !Number.isFinite(par) ||
      par < 1 ||
      par > 20
    ) {
      return null;
    }

    let dots = "";
    let extraShots = 0;
    const grid: string[] = [];
    for (const rawLine of text.split("\n")) {
      const line = rawLine.trim();
      const dotMatch = line.match(PUTTDAY_DOT_LINE_RE);
      if (dotMatch) {
        const chars = Array.from(dotMatch[1]!);
        dots = chars
          .slice(0, 20)
          .map((e) => EMOJI_TO_CODE[e] ?? "w")
          .join("");
        extraShots = dotMatch[2] ? Number.parseInt(dotMatch[2], 10) : 0;
        grid.push(line);
        break;
      }
    }

    const label = labelForScore(strokes, par);
    const puzzleDate = getPuzzleDateFromEpoch(PUTTDAY_EPOCH, puzzleNumber);
    const base: NotationEncodeInput = {
      gameSlug: "puttday",
      puzzleNumber,
      puzzleDate,
      score: strokes,
      maxScore: 20,
      won: true,
      summaryLabel: `${strokes}/${par} ${label}`,
      grid,
      metadata: {
        strokes,
        par,
        label,
        ...(dots ? { dots } : {}),
        ...(extraShots > 0 ? { extraShots } : {}),
      },
    };
    const notation = this.encodeNotation(base);
    if (!PUTTDAY_NOTATION_RE.test(notation)) return null;

    return {
      ...base,
      notation,
      notationVersion: 1,
    };
  },
};
