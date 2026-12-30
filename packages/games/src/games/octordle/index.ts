import {
  getPuzzleDateFromEpoch,
  normalizeShareText,
  parseFormattedInt,
} from "../../normalize.js";
import type {
  ComparableScore,
  DecodedScore,
  GameDefinition,
  NotationEncodeInput,
  ParsedScore,
} from "../../types.js";

const OCTORDLE_HEADER_RE = /^(?:Daily\s+)?Octordle\s+#?((?:\d{1,3}(?:[,.'’ ]\d{3})+|\d+))$/i;
const OCTORDLE_SCORE_RE = /^Score:\s*((?:\d{1,3}(?:[,.'’ ]\d{3})+|\d+))$/i;
const OCTORDLE_LINE_RE = /^(?:[1-9]\uFE0F?\u20E3|🔟|🕚|🕛|🕐|🟥)+$/u;
const OCTORDLE_TOKEN_RE = /([1-9])\uFE0F?\u20E3|(🔟)|(🕚)|(🕛)|(🕐)|(🟥)/gu;
const OCTORDLE_NOTATION_RE =
  /^(\d+):([1-9ABCDX]{2})\/([1-9ABCDX]{2})\/([1-9ABCDX]{2})\/([1-9ABCDX]{2})$/;
// Octordle #1 launched on 2022-01-25, so puzzle #0 epoch is 2022-01-24
const OCTORDLE_EPOCH = "2022-01-24";

interface OctordleToken {
  ascii: string;
  emoji: string;
  value: number | null;
}

const SPECIAL_EMOJI_TOKENS: Readonly<Record<string, OctordleToken>> = {
  "🔟": { ascii: "A", emoji: "🔟", value: 10 },
  "🕚": { ascii: "B", emoji: "🕚", value: 11 },
  "🕛": { ascii: "C", emoji: "🕛", value: 12 },
  "🕐": { ascii: "D", emoji: "🕐", value: 13 },
  "🟥": { ascii: "X", emoji: "🟥", value: null },
};

const ASCII_TO_SPECIAL: Readonly<Record<string, OctordleToken>> = {
  A: SPECIAL_EMOJI_TOKENS["🔟"]!,
  B: SPECIAL_EMOJI_TOKENS["🕚"]!,
  C: SPECIAL_EMOJI_TOKENS["🕛"]!,
  D: SPECIAL_EMOJI_TOKENS["🕐"]!,
  X: SPECIAL_EMOJI_TOKENS["🟥"]!,
};

function parseOctordleLineTokens(line: string): OctordleToken[] | null {
  const compact = line.replace(/[ \t]+/g, "");
  if (!compact || !OCTORDLE_LINE_RE.test(compact)) return null;

  const tokens: OctordleToken[] = [];
  for (const match of compact.matchAll(OCTORDLE_TOKEN_RE)) {
    const digit = match[1];
    if (digit) {
      tokens.push({
        ascii: digit,
        emoji: `${digit}\uFE0F\u20E3`,
        value: Number.parseInt(digit, 10),
      });
      continue;
    }
    const special = match[2] ?? match[3] ?? match[4] ?? match[5] ?? match[6];
    const token = special ? SPECIAL_EMOJI_TOKENS[special] : undefined;
    if (!token) return null;
    tokens.push(token);
  }
  return tokens.length > 0 ? tokens : null;
}

function tokenFromAscii(ch: string): OctordleToken | null {
  if (/^[1-9]$/.test(ch)) {
    return {
      ascii: ch,
      emoji: `${ch}\uFE0F\u20E3`,
      value: Number.parseInt(ch, 10),
    };
  }
  return ASCII_TO_SPECIAL[ch] ?? null;
}

function summarizeOctordle(
  tokens: readonly OctordleToken[],
  explicitScore?: number,
): {
  boards: Array<number | null>;
  solved: number;
  won: boolean;
  score: number;
  summaryLabel: string;
  grid: string[];
} {
  const boards = tokens.map((t) => t.value);
  const solved = boards.filter((b) => b !== null).length;
  const won = solved === 8;
  const computedScore = boards.reduce<number>((sum, b) => sum + (b ?? 14), 0);
  const score = explicitScore ?? computedScore;
  const summaryLabel = won ? `Score: ${score}` : `X (${solved}/8)`;
  const grid = [
    `${tokens[0]!.emoji}${tokens[1]!.emoji}`,
    `${tokens[2]!.emoji}${tokens[3]!.emoji}`,
    `${tokens[4]!.emoji}${tokens[5]!.emoji}`,
    `${tokens[6]!.emoji}${tokens[7]!.emoji}`,
  ];
  return { boards, solved, won, score, summaryLabel, grid };
}

function getSolvedOctordleBoards(entry: ComparableScore): number {
  if (!entry.notation) return -1;
  const decoded = octordleGame.decodeNotation(
    entry.notation,
    entry.notationVersion ?? 1,
  );
  return typeof decoded?.metadata.solved === "number"
    ? decoded.metadata.solved
    : -1;
}

export const octordleGame: GameDefinition = {
  slug: "octordle",
  name: "Octordle",
  url: "https://www.britannica.com/games/octordle/daily",
  accentColor: "#8b5cf6",
  icon: "8️⃣",
  description: "Solve 8 five-letter words simultaneously in 13 guesses.",
  direction: "lower_better",
  maxScore: 104,
  epochDate: OCTORDLE_EPOCH,
  notationVersion: 1,
  encodeNotation(parsed: NotationEncodeInput): string {
    const tokens: OctordleToken[] = [];
    for (const row of parsed.grid) {
      const rowTokens = parseOctordleLineTokens(row);
      if (!rowTokens) return "";
      tokens.push(...rowTokens);
    }
    if (tokens.length !== 8) return "";

    const score =
      typeof parsed.metadata.score === "number"
        ? parsed.metadata.score
        : parsed.score;
    const pairs = [
      `${tokens[0]!.ascii}${tokens[1]!.ascii}`,
      `${tokens[2]!.ascii}${tokens[3]!.ascii}`,
      `${tokens[4]!.ascii}${tokens[5]!.ascii}`,
      `${tokens[6]!.ascii}${tokens[7]!.ascii}`,
    ];
    return `${Math.max(0, Math.round(score))}:${pairs.join("/")}`;
  },
  decodeNotation(notation: string, version = 1): DecodedScore | null {
    if (version !== 1) return null;
    const match = notation.match(OCTORDLE_NOTATION_RE);
    if (!match) return null;

    const score = Number.parseInt(match[1]!, 10);
    const chars = `${match[2]}${match[3]}${match[4]}${match[5]}`;
    const tokens: OctordleToken[] = [];
    for (const ch of chars) {
      const token = tokenFromAscii(ch);
      if (!token) return null;
      tokens.push(token);
    }
    if (tokens.length !== 8) return null;

    const { boards, solved, summaryLabel, grid } = summarizeOctordle(
      tokens,
      score,
    );
    return {
      summaryLabel,
      grid,
      metadata: { boards, solved, score },
    };
  },
  compareScores(a: ComparableScore, b: ComparableScore): number {
    if (!a.won && !b.won) {
      const aSolved = getSolvedOctordleBoards(a);
      const bSolved = getSolvedOctordleBoards(b);
      if (aSolved !== bSolved) return bSolved - aSolved;
    }
    return a.score - b.score;
  },
  parse(rawText: string): ParsedScore | null {
    const text = normalizeShareText(rawText);
    const lines = text.split("\n").map((line) => line.trim()).filter(Boolean);
    if (lines.length === 0) return null;

    let headerMatch: RegExpMatchArray | null = null;
    let headerIdx = -1;
    for (let i = 0; i < lines.length; i++) {
      const m = lines[i]?.match(OCTORDLE_HEADER_RE);
      if (m) {
        headerMatch = m;
        headerIdx = i;
        break;
      }
    }
    if (!headerMatch || headerIdx === -1) return null;

    const puzzleNumber = parseFormattedInt(headerMatch[1]!);
    const tokens: OctordleToken[] = [];
    let explicitScore: number | undefined;

    for (const line of lines.slice(headerIdx + 1)) {
      const scoreMatch = line.match(OCTORDLE_SCORE_RE);
      if (scoreMatch) {
        explicitScore = parseFormattedInt(scoreMatch[1]!);
        continue;
      }
      const lineTokens = parseOctordleLineTokens(line);
      if (lineTokens) {
        tokens.push(...lineTokens);
      }
    }
    if (tokens.length !== 8) return null;

    const { boards, solved, won, score, summaryLabel, grid } =
      summarizeOctordle(tokens, explicitScore);

    const base: NotationEncodeInput = {
      gameSlug: "octordle",
      puzzleNumber,
      puzzleDate: getPuzzleDateFromEpoch(OCTORDLE_EPOCH, puzzleNumber),
      score,
      maxScore: 104,
      won,
      summaryLabel,
      grid,
      metadata: { boards, solved, score },
    };
    const notation = this.encodeNotation(base);
    if (!OCTORDLE_NOTATION_RE.test(notation)) return null;

    return {
      ...base,
      notation,
      notationVersion: 1,
    };
  },
};
