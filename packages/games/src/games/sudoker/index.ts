import {
  normalizeShareText,
  parseDateFromText,
} from "../../normalize.js";
import type {
  DecodedScore,
  GameDefinition,
  NotationEncodeInput,
  ParseShareOptions,
  ParsedScore,
} from "../../types.js";

const SUDOKER_HEADER_RE = /^My\s+Sudoker\s+run\s*[-–—]\s*(\d{1,3}(?:\.\d{1,2})?)%/im;
const SUDOKER_NOTATION_RE = /^sk(\d{1,5})$/;

export const sudokerGame: GameDefinition = {
  slug: "sudoker",
  name: "Sudoker",
  url: "https://sudoker.io/",
  accentColor: "#0f766e",
  icon: "🃏",
  description:
    "Arrange playing cards on a 5×5 grid to build the strongest poker hands across every row and column.",
  direction: "higher_better",
  maxScore: 100,
  epochDate: "2024-01-01",
  notationVersion: 1,
  encodeNotation(parsed: NotationEncodeInput): string {
    const hundredths = Math.round(parsed.score * 100);
    if (!Number.isFinite(hundredths) || hundredths < 0 || hundredths > 10000) {
      return "";
    }
    return `sk${hundredths}`;
  },
  decodeNotation(notation: string, version = 1): DecodedScore | null {
    if (version !== 1) return null;
    const match = notation.match(SUDOKER_NOTATION_RE);
    if (!match) return null;
    const hundredths = Number.parseInt(match[1]!, 10);
    if (!Number.isFinite(hundredths) || hundredths < 0 || hundredths > 10000) {
      return null;
    }
    const pct = Number((hundredths / 100).toFixed(2));
    return {
      summaryLabel: `${pct.toFixed(2)}%`,
      grid: [`🃏 ${pct.toFixed(2)}% optimal`],
      metadata: { pct },
    };
  },
  parse(rawText: string, options?: ParseShareOptions): ParsedScore | null {
    const text = normalizeShareText(rawText);
    const match = text.match(SUDOKER_HEADER_RE);
    if (!match) return null;
    const pct = Number(Number.parseFloat(match[1]!).toFixed(2));
    if (!Number.isFinite(pct) || pct < 0 || pct > 100) return null;

    const puzzleDate =
      parseDateFromText(text) ??
      options?.fallbackDate ??
      new Date().toISOString().slice(0, 10);
    const dateNum = Number.parseInt(puzzleDate.replace(/-/g, ""), 10);

    const base: NotationEncodeInput = {
      gameSlug: "sudoker",
      puzzleNumber: dateNum,
      puzzleDate,
      score: pct,
      maxScore: 100,
      won: true,
      summaryLabel: `${pct.toFixed(2)}%`,
      grid: [`🃏 ${pct.toFixed(2)}% optimal`],
      metadata: { pct },
    };
    const notation = this.encodeNotation(base);
    if (!SUDOKER_NOTATION_RE.test(notation)) return null;

    return {
      ...base,
      notation,
      notationVersion: 1,
    };
  },
};
