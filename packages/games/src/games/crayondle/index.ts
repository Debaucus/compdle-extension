import {
  normalizeShareText,
} from "../../normalize.js";
import type {
  DecodedScore,
  GameDefinition,
  NotationEncodeInput,
  ParsedScore,
} from "../../types.js";

const CRAYONDLE_HEADER_RE = /^🖍️?\s*Crayondle\s+(\d{4}-\d{2}-\d{2})$/im;
const CRAYONDLE_BAR_RE = /^([█░]{10})\s+(\d{1,3})%(\*)?$/m;
const CRAYONDLE_NOTATION_RE = /^cr(\d{1,3})(\*)?$/;

function buildBar(score: number): string {
  const filled = Math.max(0, Math.min(10, Math.round(score / 10)));
  return `${"█".repeat(filled)}${"░".repeat(10 - filled)}`;
}

export const crayondleGame: GameDefinition = {
  slug: "crayondle",
  name: "Crayondle",
  url: "https://crayondle.com/",
  accentColor: "#f59e0b",
  icon: "🖍️",
  description:
    "Match today's named crayon color from memory using a color picker.",
  direction: "higher_better",
  maxScore: 100,
  epochDate: "2026-03-01",
  resetUtcHour: 8,
  notationVersion: 1,
  encodeNotation(parsed: NotationEncodeInput): string {
    const score = Math.round(parsed.score);
    if (!Number.isFinite(score) || score < 0 || score > 100) return "";
    const easy = parsed.metadata?.easyMode === true ? "*" : "";
    return `cr${score}${easy}`;
  },
  decodeNotation(notation: string, version = 1): DecodedScore | null {
    if (version !== 1) return null;
    const match = notation.match(CRAYONDLE_NOTATION_RE);
    if (!match) return null;
    const score = Number.parseInt(match[1]!, 10);
    if (!Number.isFinite(score) || score < 0 || score > 100) return null;
    const easyMode = Boolean(match[2]);
    return {
      summaryLabel: `${score}%${easyMode ? "*" : ""}`,
      grid: [`${buildBar(score)} ${score}%${easyMode ? "*" : ""}`],
      metadata: { score, easyMode },
    };
  },
  parse(rawText: string): ParsedScore | null {
    const text = normalizeShareText(rawText);
    const headerMatch = text.match(CRAYONDLE_HEADER_RE);
    if (!headerMatch) return null;
    const puzzleDate = headerMatch[1]!;

    const barMatch = text.match(CRAYONDLE_BAR_RE);
    if (!barMatch) return null;
    const score = Number.parseInt(barMatch[2]!, 10);
    if (!Number.isFinite(score) || score < 0 || score > 100) return null;
    const easyMode = Boolean(barMatch[3]);

    const lines = text.split("\n").map((l) => l.trim()).filter(Boolean);
    const puzzleTitle =
      lines[1] && !/^[█░]/.test(lines[1]) ? lines[1] : undefined;
    const dateNum = Number.parseInt(puzzleDate.replace(/-/g, ""), 10);
    const grid = [`${buildBar(score)} ${score}%${easyMode ? "*" : ""}`];

    const base: NotationEncodeInput = {
      gameSlug: "crayondle",
      puzzleNumber: dateNum,
      puzzleDate,
      score,
      maxScore: 100,
      won: true,
      summaryLabel: `${score}%${easyMode ? "*" : ""}`,
      grid,
      metadata: { score, easyMode },
    };
    const notation = this.encodeNotation(base);
    if (!CRAYONDLE_NOTATION_RE.test(notation)) return null;

    return {
      ...base,
      ...(puzzleTitle ? { puzzleTitle } : {}),
      notation,
      notationVersion: 1,
    };
  },
};
