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

const QUORDLE_HEADER_RE = /^(?:Daily\s+)?Quordle\s+#?((?:\d{1,3}(?:[,.'’ ]\d{3})+|\d+))$/i;
const QUORDLE_LINE_RE = /^(?:[1-9]\uFE0F?\u20E3|🟥)+$/u;
const QUORDLE_TOKEN_RE = /([1-9])\uFE0F?\u20E3|(🟥)/gu;
const QUORDLE_NOTATION_RE = /^([1-9X]{2})\/([1-9X]{2})$/;
// Quordle #1 launched on 2022-01-25, so puzzle #0 epoch is 2022-01-24
const QUORDLE_EPOCH = "2022-01-24";

interface QuordleToken {
  ascii: string;
  emoji: string;
  value: number | null;
}

function parseQuordleLineTokens(line: string): QuordleToken[] | null {
  const compact = line.replace(/[ \t]+/g, "");
  if (!compact || !QUORDLE_LINE_RE.test(compact)) return null;

  const tokens: QuordleToken[] = [];
  for (const match of compact.matchAll(QUORDLE_TOKEN_RE)) {
    const digit = match[1];
    if (digit) {
      tokens.push({
        ascii: digit,
        emoji: `${digit}\uFE0F\u20E3`,
        value: Number.parseInt(digit, 10),
      });
    } else if (match[2]) {
      tokens.push({
        ascii: "X",
        emoji: "🟥",
        value: null,
      });
    }
  }
  return tokens.length > 0 ? tokens : null;
}

function tokenFromAscii(ch: string): QuordleToken | null {
  if (ch === "X") {
    return { ascii: "X", emoji: "🟥", value: null };
  }
  if (/^[1-9]$/.test(ch)) {
    return {
      ascii: ch,
      emoji: `${ch}\uFE0F\u20E3`,
      value: Number.parseInt(ch, 10),
    };
  }
  return null;
}

function summarizeQuordle(
  tokens: readonly QuordleToken[],
): {
  quadrants: Array<number | null>;
  solved: number;
  won: boolean;
  score: number;
  summaryLabel: string;
  grid: string[];
} {
  const quadrants = tokens.map((t) => t.value);
  const solved = quadrants.filter((q) => q !== null).length;
  const won = solved === 4;
  const score = quadrants.reduce<number>((sum, q) => sum + (q ?? 10), 0);
  const summaryLabel = won ? `${score} guesses` : `X (${solved}/4)`;
  const grid = [
    `${tokens[0]!.emoji}${tokens[1]!.emoji}`,
    `${tokens[2]!.emoji}${tokens[3]!.emoji}`,
  ];
  return { quadrants, solved, won, score, summaryLabel, grid };
}

function getSolvedQuordleWords(entry: ComparableScore): number {
  if (!entry.notation) return -1;
  const decoded = quordleGame.decodeNotation(
    entry.notation,
    entry.notationVersion ?? 1,
  );
  return typeof decoded?.metadata.solved === "number"
    ? decoded.metadata.solved
    : -1;
}

export const quordleGame: GameDefinition = {
  slug: "quordle",
  name: "Quordle",
  url: "https://www.merriam-webster.com/games/quordle/",
  accentColor: "#ec4899",
  icon: "4️⃣",
  description: "Solve 4 five-letter words simultaneously in 9 guesses.",
  direction: "lower_better",
  maxScore: 36,
  epochDate: QUORDLE_EPOCH,
  notationVersion: 1,
  encodeNotation(parsed: NotationEncodeInput): string {
    const tokens: QuordleToken[] = [];
    for (const row of parsed.grid) {
      const rowTokens = parseQuordleLineTokens(row);
      if (!rowTokens) return "";
      tokens.push(...rowTokens);
    }
    if (tokens.length !== 4) return "";
    return `${tokens[0]!.ascii}${tokens[1]!.ascii}/${tokens[2]!.ascii}${tokens[3]!.ascii}`;
  },
  decodeNotation(notation: string, version = 1): DecodedScore | null {
    if (version !== 1) return null;
    const match = notation.match(QUORDLE_NOTATION_RE);
    if (!match) return null;

    const chars = `${match[1]}${match[2]}`;
    const tokens: QuordleToken[] = [];
    for (const ch of chars) {
      const token = tokenFromAscii(ch);
      if (!token) return null;
      tokens.push(token);
    }
    if (tokens.length !== 4) return null;

    const { quadrants, solved, summaryLabel, grid } = summarizeQuordle(tokens);
    return {
      summaryLabel,
      grid,
      metadata: { quadrants, solved },
    };
  },
  compareScores(a: ComparableScore, b: ComparableScore): number {
    if (!a.won && !b.won) {
      const aSolved = getSolvedQuordleWords(a);
      const bSolved = getSolvedQuordleWords(b);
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
      const m = lines[i]?.match(QUORDLE_HEADER_RE);
      if (m) {
        headerMatch = m;
        headerIdx = i;
        break;
      }
    }
    if (!headerMatch || headerIdx === -1) return null;

    const puzzleNumber = parseFormattedInt(headerMatch[1]!);
    const tokens: QuordleToken[] = [];
    for (const line of lines.slice(headerIdx + 1)) {
      const lineTokens = parseQuordleLineTokens(line);
      if (!lineTokens) continue;
      tokens.push(...lineTokens);
    }
    if (tokens.length !== 4) return null;

    const { quadrants, solved, won, score, summaryLabel, grid } =
      summarizeQuordle(tokens);

    const base: NotationEncodeInput = {
      gameSlug: "quordle",
      puzzleNumber,
      puzzleDate: getPuzzleDateFromEpoch(QUORDLE_EPOCH, puzzleNumber),
      score,
      maxScore: 36,
      won,
      summaryLabel,
      grid,
      metadata: { quadrants, solved },
    };
    const notation = this.encodeNotation(base);
    if (!QUORDLE_NOTATION_RE.test(notation)) return null;

    return {
      ...base,
      notation,
      notationVersion: 1,
    };
  },
};
