import {
  getPuzzleDateFromEpoch,
  normalizeFormattedDecimalString,
  normalizeShareText,
  parseFormattedInt,
} from "../../normalize.js";
import type {
  DecodedScore,
  GameDefinition,
  NotationEncodeInput,
  ParsedScore,
} from "../../types.js";

// From The Think platform launched 2026-01-30, so puzzle #0 epoch is 2026-01-29
const HEADLINE_EPOCH = "2026-01-29";

const HEADER_RE = /^(?:🗺️?\s*)?Headline\s+#((?:\d{1,3}(?:[,.'’ ]\d{3})+|\d+))\b/imu;
const SCORE_RE = /^((?:\d{1,3}(?:[,.'’ ]\d{3})+|\d+))\s*\/\s*((?:\d{1,3}(?:[,.'’ ]\d{3})+|\d+))\s*$/m;
const ROUND_RE =
  /^(🌎|🌍|🌏|🌐)\s+((?:\d{1,3}(?:[,.'’ ]\d{3})+|\d+))\s*[•·-]\s*((?:\d{1,3}(?:[,.'’ ]\d{3})+|\d+)(?:[.,]\d+)?)\s*(mi|km|m|ft)\s+off$/iu;
const NOTATION_RE = /^hl(\d{1,6})\/(\d{1,6}):([AESW]\d+-\d+(?:\.\d+)?(?:mi|km|m|ft)(?:\/[AESW]\d+-\d+(?:\.\d+)?(?:mi|km|m|ft))*)$/;

const EMOJI_TO_CODE: Record<string, string> = { "🌎": "A", "🌍": "E", "🌏": "S", "🌐": "W" };
const CODE_TO_EMOJI: Record<string, string> = { A: "🌎", E: "🌍", S: "🌏", W: "🌐" };

function formatRound(code: string, pts: number, dist: string, unit: string): string {
  return `${CODE_TO_EMOJI[code] ?? "🌐"} ${pts.toLocaleString("en-US")} • ${dist} ${unit} off`;
}

export const headlineGame: GameDefinition = {
  slug: "headline",
  name: "Headline",
  url: "https://www.fromthethink.com/headline",
  accentColor: "#0369a1",
  icon: "🗺️",
  description:
    "Pin the locations of 5 daily news headlines on the map: score up to 5,000 points based on distance accuracy.",
  direction: "higher_better",
  maxScore: 5000,
  epochDate: HEADLINE_EPOCH,
  notationVersion: 1,
  encodeNotation(parsed: NotationEncodeInput): string {
    const score = Math.round(parsed.score);
    const maxScore = Math.round(parsed.maxScore || 5000);
    const parts: string[] = [];
    for (const line of parsed.grid) {
      const m = line.match(ROUND_RE);
      if (!m) return "";
      const code = EMOJI_TO_CODE[m[1]!] ?? "W";
      const pts = parseFormattedInt(m[2]!);
      const dist = normalizeFormattedDecimalString(m[3]!);
      const unit = m[4]!.toLowerCase();
      parts.push(`${code}${pts}-${dist}${unit}`);
    }
    if (parts.length === 0 || !Number.isFinite(score) || maxScore <= 0) return "";
    return `hl${score}/${maxScore}:${parts.join("/")}`;
  },
  decodeNotation(notation: string, version = 1): DecodedScore | null {
    if (version !== 1) return null;
    const m = notation.match(NOTATION_RE);
    if (!m) return null;
    const score = Number.parseInt(m[1]!, 10);
    const maxScore = Number.parseInt(m[2]!, 10);
    const rows: string[] = [];
    for (const tok of m[3]!.split("/")) {
      const rm = tok.match(/^([AESW])(\d+)-(\d+(?:\.\d+)?)(mi|km|m|ft)$/);
      if (!rm) return null;
      rows.push(formatRound(rm[1]!, Number.parseInt(rm[2]!, 10), rm[3]!, rm[4]!));
    }
    return {
      summaryLabel: `${score.toLocaleString("en-US")}/${maxScore.toLocaleString("en-US")}`,
      grid: rows,
      metadata: { score, maxScore },
    };
  },
  parse(rawText: string): ParsedScore | null {
    const text = normalizeShareText(rawText);
    const hm = text.match(HEADER_RE);
    const sm = text.match(SCORE_RE);
    if (!hm || !sm) return null;

    const puzzleNumber = parseFormattedInt(hm[1]!);
    const score = parseFormattedInt(sm[1]!);
    const maxScore = parseFormattedInt(sm[2]!);
    if (!Number.isFinite(puzzleNumber) || puzzleNumber <= 0 || !Number.isFinite(score) || maxScore <= 0) {
      return null;
    }

    const rows: string[] = [];
    for (const rawLine of text.split("\n")) {
      const m = rawLine.trim().match(ROUND_RE);
      if (!m) continue;
      const code = EMOJI_TO_CODE[m[1]!] ?? "W";
      const pts = parseFormattedInt(m[2]!);
      const dist = normalizeFormattedDecimalString(m[3]!);
      const unit = m[4]!.toLowerCase();
      rows.push(formatRound(code, pts, dist, unit));
    }
    if (rows.length === 0) return null;

    const base: NotationEncodeInput = {
      gameSlug: "headline",
      puzzleNumber,
      puzzleDate: getPuzzleDateFromEpoch(HEADLINE_EPOCH, puzzleNumber),
      score,
      maxScore,
      won: true,
      summaryLabel: `${score.toLocaleString("en-US")}/${maxScore.toLocaleString("en-US")}`,
      grid: rows,
      metadata: { score, maxScore },
    };
    const notation = this.encodeNotation(base);
    if (!NOTATION_RE.test(notation)) return null;
    return { ...base, notation, notationVersion: 1 };
  },
};
