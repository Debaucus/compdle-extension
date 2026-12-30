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

// startDate = 2025-09-10 (#1) -> epoch (#0) is 2025-09-09
const EPOCH = "2025-09-09";
const NUM = "(?:\\d{1,3}(?:[,.'’ ]\\d{3})+|\\d+)";
const HEADER_RE = new RegExp(
  `^#?(?:𝗚𝗢𝗔𝗟𝙇𝙀𝙎𝙎|GoalLess)\\s+#?(${NUM})\\b`,
  "iu",
);
const SCORE_LINE_RE = /^⬜{3}(\p{Extended_Pictographic}\uFE0F?)?((?:[0-9]\uFE0F?\u20E3){1,4})⬜{3}$/u;
const ROW_RE = /^((?:[🟩⬜🟪🟥]{10}))\s+((?:\d{1,3}|❌))$/u;
const NOTATION_RE = /^gls(\d{1,4}):((?:[0-9]{1,3}|X)(?:,(?:[0-9]{1,3}|X))*)$/;

function keycapsToInt(raw: string): number {
  const digits = raw.replace(/\uFE0F?\u20E3/g, "");
  return Number.parseInt(digits, 10);
}

function intToKeycaps(score: number): string {
  return [...String(Math.max(0, Math.round(score))).padStart(3, "0")]
    .map((d) => `${d}\uFE0F\u20E3`)
    .join("");
}

function rowForCount(val: string): string {
  if (val === "X") return `${"🟥".repeat(10)} ❌`;
  const n = Number.parseInt(val, 10);
  if (n === 0) return `${"🟪".repeat(10)} 0`;
  const greens = Math.max(0, Math.min(10, Math.round(10 - n / 10)));
  return `${"🟩".repeat(greens)}${"⬜".repeat(10 - greens)} ${n}`;
}

export const goallessGame: GameDefinition = {
  slug: "goalless",
  name: "GoalLess",
  url: "https://playfootball.games/goalless/",
  accentColor: "#7c3aed",
  icon: "🟪",
  description:
    "Take your longshots in PlayFootball's daily Pointless-style football quiz where rare answers win.",
  direction: "lower_better",
  maxScore: 1000,
  epochDate: EPOCH,
  notationVersion: 1,
  encodeNotation(parsed: NotationEncodeInput): string {
    const score = Math.max(0, Math.round(parsed.score));
    const counts = Array.isArray(parsed.metadata?.counts)
      ? (parsed.metadata.counts as Array<number | null>)
      : [];
    const tokens = counts.map((c) => (c === null ? "X" : String(Math.max(0, Math.min(100, Math.round(c))))));
    if (tokens.length === 0) return "";
    return `gls${score}:${tokens.join(",")}`;
  },
  decodeNotation(notation: string, version = 1): DecodedScore | null {
    if (version !== 1) return null;
    const m = notation.match(NOTATION_RE);
    if (!m) return null;
    const score = Number.parseInt(m[1]!, 10);
    const tokens = m[2]!.split(",");
    const counts = tokens.map((t) => (t === "X" ? null : Number.parseInt(t, 10)));
    return {
      summaryLabel: `${score} pts`,
      grid: [
        `⬜⬜⬜${intToKeycaps(score)}⬜⬜⬜`,
        ...tokens.map(rowForCount),
      ],
      metadata: { score, counts },
    };
  },
  parse(rawText: string): ParsedScore | null {
    const text = normalizeShareText(rawText);
    const lines = text.split("\n").map((l) => l.trim()).filter(Boolean);
    if (lines.length < 2) return null;

    const hm = lines[0]!.match(HEADER_RE);
    if (!hm) return null;
    const puzzleNumber = parseFormattedInt(hm[1]!);
    if (!Number.isFinite(puzzleNumber) || puzzleNumber < 1) return null;

    let score: number | null = null;
    const counts: Array<number | null> = [];
    for (const line of lines.slice(1)) {
      const cleaned = stripEmojiVariationSelectors(line);
      const sm = cleaned.match(SCORE_LINE_RE);
      if (sm && score === null) {
        score = keycapsToInt(sm[2]!);
        continue;
      }
      const rm = cleaned.match(ROW_RE);
      if (rm) {
        counts.push(rm[2] === "❌" ? null : Number.parseInt(rm[2]!, 10));
      }
    }
    if (score === null || counts.length === 0) return null;

    const base: NotationEncodeInput = {
      gameSlug: "goalless",
      puzzleNumber,
      puzzleDate: getPuzzleDateFromEpoch(EPOCH, puzzleNumber),
      score,
      maxScore: 1000,
      won: true,
      summaryLabel: `${score} pts`,
      grid: [`⬜⬜⬜${intToKeycaps(score)}⬜⬜⬜`, ...counts.map((c) => rowForCount(c === null ? "X" : String(c)))],
      metadata: { score, counts },
    };
    const notation = this.encodeNotation(base);
    if (!NOTATION_RE.test(notation)) return null;
    return { ...base, notation, notationVersion: 1 };
  },
};
