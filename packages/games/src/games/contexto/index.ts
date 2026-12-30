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

const CONTEXTO_HEADER_RE =
  /^I\s+played\s+contexto\.me\s+#((?:\d{1,3}(?:[,.'’ ]\d{3})+|\d+))\s+and\s+(got\s+it|gave\s+up)\s+in\s+((?:\d{1,3}(?:[,.'’ ]\d{3})+|\d+))\s+guess(?:es)?(?:\s+and\s+((?:\d{1,3}(?:[,.'’ ]\d{3})+|\d+))\s+hints?)?\.?$/i;
const CONTEXTO_BAR_RE = /^([🟩🟨🟥]+)\s+((?:\d{1,3}(?:[,.'’ ]\d{3})+|\d+))$/u;
const CONTEXTO_NOTATION_RE =
  /^([WX])(\d+)h(\d+):([GYR]\d+x\d+(?:\/[GYR]\d+x\d+)*)$/;
const CONTEXTO_BAR_TOKEN_RE = /^([GYR])(\d+)x(\d+)$/;
// Contexto #1 launched on 2022-09-18, so puzzle #0 epoch is 2022-09-17
const CONTEXTO_EPOCH = "2022-09-17";
const MAX_BAR_LENGTH = 40;

const CONTEXTO_TO_ASCII: Record<string, string> = {
  "🟩": "G",
  "🟨": "Y",
  "🟥": "R",
};

const ASCII_TO_CONTEXTO: Record<string, string> = {
  G: "🟩",
  Y: "🟨",
  R: "🟥",
};

interface ContextoBar {
  ascii: string;
  emoji: string;
  barLen: number;
  count: number;
}

function parseContextoBarLine(line: string): ContextoBar | null {
  const match = line.match(CONTEXTO_BAR_RE);
  if (!match) return null;

  const chars = Array.from(match[1]!);
  if (chars.length < 1 || chars.length > MAX_BAR_LENGTH) return null;

  const first = chars[0]!;
  const ascii = CONTEXTO_TO_ASCII[first];
  if (!ascii || !chars.every((c) => c === first)) return null;

  const count = parseFormattedInt(match[2]!);
  if (!Number.isFinite(count) || count < 0) return null;

  return {
    ascii,
    emoji: first,
    barLen: chars.length,
    count,
  };
}

function summarizeContexto(
  won: boolean,
  guesses: number,
  hints: number,
): string {
  const guessLabel = `${guesses} ${guesses === 1 ? "guess" : "guesses"}`;
  const hintLabel = `${hints} ${hints === 1 ? "hint" : "hints"}`;
  if (!won) {
    return hints > 0 ? `X (${guessLabel}, ${hintLabel})` : `X (${guessLabel})`;
  }
  return hints > 0 ? `${guesses} (${hintLabel})` : guessLabel;
}

export const contextoGame: GameDefinition = {
  slug: "contexto",
  name: "Contexto",
  url: "https://contexto.me",
  accentColor: "#06b6d4",
  icon: "📡",
  description: "Find the secret word by AI semantic similarity rank.",
  direction: "lower_better",
  maxScore: 200,
  epochDate: CONTEXTO_EPOCH,
  notationVersion: 1,
  encodeNotation(parsed: NotationEncodeInput): string {
    const outcome = parsed.won ? "W" : "X";
    const guesses =
      typeof parsed.metadata.guesses === "number"
        ? parsed.metadata.guesses
        : parsed.score;
    const hints =
      typeof parsed.metadata.hints === "number" ? parsed.metadata.hints : 0;

    const encodedBars: string[] = [];
    for (const line of parsed.grid) {
      const bar = parseContextoBarLine(line);
      if (!bar) return "";
      encodedBars.push(`${bar.ascii}${bar.barLen}x${bar.count}`);
    }
    if (encodedBars.length === 0) return "";

    return `${outcome}${Math.max(0, Math.round(guesses))}h${Math.max(0, Math.round(hints))}:${encodedBars.join("/")}`;
  },
  decodeNotation(notation: string, version = 1): DecodedScore | null {
    if (version !== 1) return null;
    const match = notation.match(CONTEXTO_NOTATION_RE);
    if (!match) return null;

    const won = match[1] === "W";
    const guesses = Number.parseInt(match[2]!, 10);
    const hints = Number.parseInt(match[3]!, 10);
    const grid: string[] = [];

    for (const part of match[4]!.split("/")) {
      const barMatch = part.match(CONTEXTO_BAR_TOKEN_RE);
      if (!barMatch) return null;
      const emoji = ASCII_TO_CONTEXTO[barMatch[1]!];
      const barLen = Number.parseInt(barMatch[2]!, 10);
      const count = Number.parseInt(barMatch[3]!, 10);
      if (!emoji || barLen < 1 || barLen > MAX_BAR_LENGTH) return null;
      grid.push(`${emoji.repeat(barLen)} ${count}`);
    }
    if (grid.length === 0) return null;

    return {
      summaryLabel: summarizeContexto(won, guesses, hints),
      grid,
      metadata: { guesses, hints },
    };
  },
  parse(rawText: string): ParsedScore | null {
    const text = normalizeShareText(rawText);
    const lines = text.split("\n").map((line) => line.trim()).filter(Boolean);
    if (lines.length === 0) return null;

    let headerMatch: RegExpMatchArray | null = null;
    let headerIdx = -1;
    for (let i = 0; i < lines.length; i++) {
      const m = lines[i]?.match(CONTEXTO_HEADER_RE);
      if (m) {
        headerMatch = m;
        headerIdx = i;
        break;
      }
    }
    if (!headerMatch || headerIdx === -1) return null;

    const puzzleNumber = parseFormattedInt(headerMatch[1]!);
    const won = headerMatch[2]!.toLowerCase().startsWith("got");
    const guesses = parseFormattedInt(headerMatch[3]!);
    const hints = headerMatch[4] ? parseFormattedInt(headerMatch[4]) : 0;

    const grid: string[] = [];
    for (const line of lines.slice(headerIdx + 1)) {
      const bar = parseContextoBarLine(line);
      if (!bar) continue;
      grid.push(`${bar.emoji.repeat(bar.barLen)} ${bar.count}`);
    }
    if (grid.length === 0) return null;

    const base: NotationEncodeInput = {
      gameSlug: "contexto",
      puzzleNumber,
      puzzleDate: getPuzzleDateFromEpoch(CONTEXTO_EPOCH, puzzleNumber),
      score: guesses,
      maxScore: 200,
      won,
      summaryLabel: summarizeContexto(won, guesses, hints),
      grid,
      metadata: { guesses, hints },
    };
    const notation = this.encodeNotation(base);
    if (!CONTEXTO_NOTATION_RE.test(notation)) return null;

    return {
      ...base,
      notation,
      notationVersion: 1,
    };
  },
};
