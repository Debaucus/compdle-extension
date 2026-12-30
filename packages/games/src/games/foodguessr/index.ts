import {
  getPuzzleNumberForDate,
  normalizeShareText,
  parseDateFromText,
  parseFormattedInt,
} from "../../normalize.js";
import type {
  DecodedScore,
  GameDefinition,
  NotationEncodeInput,
  ParseShareOptions,
  ParsedScore,
} from "../../types.js";

const FOODGUESSR_HINT_RE =
  /FoodGuessr\s+Daily\b|^FoodGuessr(?:\s+Daily\s+Double)?\s*-\s*/im;
const FOODGUESSR_NON_DAILY_RE = /\b(?:Plate-Off|Cuisine\s+Match)\b/i;
const FOODGUESSR_GOT_RE =
  /I\s+got\s+((?:\d{1,3}(?:[,.'’ ]\d{3})+|\d+))\s+on\s+the\s+FoodGuessr/i;
const FOODGUESSR_TOTAL_RE =
  /Total\s+score:\s*((?:\d{1,3}(?:[,.'’ ]\d{3})+|\d+))\s*\/\s*15[,.'’ ]?000/i;
const FOODGUESSR_ROUND_RE =
  /^([🌑🌘🌗🌖🌕]{5})\s+((?:\d{1,3}(?:[,.'’ ]\d{3})+|\d+))\s*(?:\(Round\s+(\d)\)|[⋅·•\-]\s*Round\s+(\d))/iu;
const FOODGUESSR_NOTATION_RE =
  /^t(\d+):([0-4]{5}:\d+\/[0-4]{5}:\d+\/[0-4]{5}:\d+)$/;

const FOODGUESSR_EPOCH = "2023-08-01";

const MOON_TO_DIGIT: Record<string, string> = {
  "🌑": "0",
  "🌘": "1",
  "🌗": "2",
  "🌖": "3",
  "🌕": "4",
};

const DIGIT_TO_MOON: Record<string, string> = {
  "0": "🌑",
  "1": "🌘",
  "2": "🌗",
  "3": "🌖",
  "4": "🌕",
};

function encodeMoons(moons: string): string | null {
  const chars = Array.from(moons);
  if (chars.length !== 5) return null;
  let out = "";
  for (const ch of chars) {
    const d = MOON_TO_DIGIT[ch];
    if (!d) return null;
    out += d;
  }
  return out;
}

function decodeMoons(digits: string): string | null {
  if (digits.length !== 5) return null;
  let out = "";
  for (const d of digits) {
    const m = DIGIT_TO_MOON[d];
    if (!m) return null;
    out += m;
  }
  return out;
}

function formatRoundLine(moons: string, pts: number, roundIndex: number): string {
  const perf = pts === 5000 ? " 💯" : "";
  return `${moons} ${pts.toLocaleString("en-US")} (Round ${roundIndex + 1})${perf}`;
}

function summarizeFoodGuessr(total: number): string {
  return `${total.toLocaleString("en-US")}/15,000`;
}

export const foodguessrGame: GameDefinition = {
  slug: "foodguessr",
  name: "Food Guessr",
  url: "https://www.foodguessr.com/",
  accentColor: "#f97316",
  icon: "🍜",
  description:
    "Identify the country of origin for 3 daily dishes from around the world.",
  direction: "higher_better",
  maxScore: 15000,
  epochDate: FOODGUESSR_EPOCH,
  resetUtcHour: 0,
  notationVersion: 1,
  encodeNotation(parsed: NotationEncodeInput): string {
    const parts: string[] = [];
    for (const row of parsed.grid) {
      const m = row.match(FOODGUESSR_ROUND_RE);
      if (!m) continue;
      const digits = encodeMoons(m[1]!);
      if (!digits) continue;
      const pts = parseFormattedInt(m[2]!);
      parts.push(`${digits}:${pts}`);
    }
    if (parts.length !== 3) return "";
    const total = Math.max(0, Math.min(15000, Math.round(parsed.score)));
    return `t${total}:${parts.join("/")}`;
  },
  decodeNotation(notation: string, version = 1): DecodedScore | null {
    if (version !== 1) return null;
    const match = notation.match(FOODGUESSR_NOTATION_RE);
    if (!match) return null;

    const total = Number.parseInt(match[1]!, 10);
    if (total < 0 || total > 15000) return null;

    const segs = match[2]!.split("/");
    if (segs.length !== 3) return null;

    const grid: string[] = [];
    const rounds: number[] = [];
    for (let i = 0; i < segs.length; i++) {
      const [digits, rawPts] = segs[i]!.split(":");
      const moons = digits ? decodeMoons(digits) : null;
      const pts = rawPts !== undefined ? Number.parseInt(rawPts, 10) : Number.NaN;
      if (!moons || !Number.isFinite(pts) || pts < 0 || pts > 5000) return null;
      rounds.push(pts);
      grid.push(formatRoundLine(moons, pts, i));
    }

    return {
      summaryLabel: summarizeFoodGuessr(total),
      grid,
      metadata: { points: total, rounds },
    };
  },
  parse(rawText: string, options?: ParseShareOptions): ParsedScore | null {
    const text = normalizeShareText(rawText);
    if (FOODGUESSR_NON_DAILY_RE.test(text)) return null;
    if (!FOODGUESSR_HINT_RE.test(text)) return null;

    const lines = text.split("\n").map((line) => line.trim()).filter(Boolean);
    const parsedRounds: Array<{
      roundIndex: number;
      moons: string;
      pts: number;
    }> = [];

    for (const line of lines) {
      const m = line.match(FOODGUESSR_ROUND_RE);
      if (!m) continue;
      const moons = m[1]!;
      if (!encodeMoons(moons)) continue;
      const pts = parseFormattedInt(m[2]!);
      const rNum = Number.parseInt(m[3] ?? m[4] ?? "0", 10);
      if (!Number.isFinite(pts) || pts < 0 || pts > 5000) continue;
      parsedRounds.push({
        roundIndex: rNum >= 1 && rNum <= 3 ? rNum - 1 : parsedRounds.length,
        moons,
        pts,
      });
    }

    if (parsedRounds.length !== 3) return null;
    parsedRounds.sort((a, b) => a.roundIndex - b.roundIndex);

    const grid = parsedRounds.map((r, idx) => formatRoundLine(r.moons, r.pts, idx));
    const rounds = parsedRounds.map((r) => r.pts);
    const roundSum = rounds.reduce((acc, n) => acc + n, 0);

    const gotMatch = text.match(FOODGUESSR_GOT_RE);
    const totalMatch = text.match(FOODGUESSR_TOTAL_RE);
    const explicitTotal = gotMatch
      ? parseFormattedInt(gotMatch[1]!)
      : totalMatch
        ? parseFormattedInt(totalMatch[1]!)
        : null;
    const total = explicitTotal ?? roundSum;
    if (!Number.isFinite(total) || total < 0 || total > 15000) return null;

    const puzzleDate =
      parseDateFromText(text) ??
      options?.fallbackDate ??
      new Date().toISOString().slice(0, 10);
    const puzzleNumber = getPuzzleNumberForDate(FOODGUESSR_EPOCH, puzzleDate);

    const base: NotationEncodeInput = {
      gameSlug: "foodguessr",
      puzzleNumber,
      puzzleDate,
      score: total,
      maxScore: 15000,
      won: true,
      summaryLabel: summarizeFoodGuessr(total),
      grid,
      metadata: { points: total, rounds },
    };
    const notation = this.encodeNotation(base);
    if (!FOODGUESSR_NOTATION_RE.test(notation)) return null;

    return {
      ...base,
      notation,
      notationVersion: 1,
    };
  },
};
