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

// #1 launched on 2026-10-04, so puzzle #0 epoch is 2026-10-03
const PUTTSIES_EPOCH = "2026-10-03";

const PUTTSIES_HEADER_RE =
  /^Puttsies\s+No\.\s*((?:\d{1,3}(?:[,.'’ ]\d{3})+|\d+))\s*[·•\-–—]\s*(\d{1,3})\s+strokes?(?:\s*\((E|even|[+-]\d+)\))?$/im;
const PUTTSIES_GRID_RE = /^((?:🟪|🟩|🟨|🟧|🟥|⬛|⬜){1,18})(?:\s*🔥\s*\d+)?$/u;
const PUTTSIES_NOTATION_RE =
  /^pt(\d{1,3})(?:([+-]\d+|E))?(?::([PGYORBW]{1,18}))?$/;

const EMOJI_TO_CODE: Record<string, string> = {
  "🟪": "P",
  "🟩": "G",
  "🟨": "Y",
  "🟧": "O",
  "🟥": "R",
  "⬛": "B",
  "⬜": "W",
};

const CODE_TO_EMOJI: Record<string, string> = {
  P: "🟪",
  G: "🟩",
  Y: "🟨",
  O: "🟧",
  R: "🟥",
  B: "⬛",
  W: "⬜",
};

function normalizeToPar(raw: string | undefined): string {
  if (!raw) return "";
  if (/^(?:e|even)$/i.test(raw)) return "E";
  const n = Number.parseInt(raw, 10);
  if (!Number.isFinite(n)) return "";
  if (n === 0) return "E";
  return n > 0 ? `+${n}` : `${n}`;
}

export const puttsiesGame: GameDefinition = {
  slug: "puttsies",
  name: "Puttsies",
  url: "https://www.puttsies.dev/",
  accentColor: "#e0553d",
  icon: "⛳",
  description:
    "Putt nine quirky household mini golf holes every day in as few strokes as possible.",
  direction: "lower_better",
  maxScore: 54,
  epochDate: PUTTSIES_EPOCH,
  resetUtcHour: 0,
  notationVersion: 1,
  encodeNotation(parsed: NotationEncodeInput): string {
    const strokes = Math.round(parsed.score);
    if (!Number.isFinite(strokes) || strokes < 1 || strokes > 200) return "";
    const toPar =
      typeof parsed.metadata?.toPar === "string"
        ? normalizeToPar(parsed.metadata.toPar)
        : "";
    const squares =
      typeof parsed.metadata?.squares === "string"
        ? parsed.metadata.squares.replace(/[^PGYORBW]/g, "").slice(0, 18)
        : "";
    return `pt${strokes}${toPar}${squares ? `:${squares}` : ""}`;
  },
  decodeNotation(notation: string, version = 1): DecodedScore | null {
    if (version !== 1) return null;
    const match = notation.match(PUTTSIES_NOTATION_RE);
    if (!match) return null;
    const strokes = Number.parseInt(match[1]!, 10);
    if (!Number.isFinite(strokes) || strokes < 1 || strokes > 200) return null;
    const toPar = match[2] ?? "";
    const squares = match[3] ?? "";
    const baseLabel = strokes === 1 ? "1 stroke" : `${strokes} strokes`;
    const summaryLabel = toPar ? `${baseLabel} (${toPar})` : baseLabel;
    const grid = squares
      ? [[...squares].map((c) => CODE_TO_EMOJI[c] ?? "⬜").join("")]
      : [];
    return {
      summaryLabel,
      grid,
      metadata: {
        strokes,
        ...(toPar ? { toPar } : {}),
        ...(squares ? { squares } : {}),
      },
    };
  },
  parse(rawText: string): ParsedScore | null {
    const text = normalizeShareText(rawText);
    const headerMatch = text.match(PUTTSIES_HEADER_RE);
    if (!headerMatch) return null;
    const puzzleNumber = parseFormattedInt(headerMatch[1]!);
    const strokes = Number.parseInt(headerMatch[2]!, 10);
    if (
      !Number.isFinite(puzzleNumber) ||
      puzzleNumber <= 0 ||
      !Number.isFinite(strokes) ||
      strokes < 1 ||
      strokes > 200
    ) {
      return null;
    }

    const toPar = normalizeToPar(headerMatch[3]);
    let squares = "";
    const grid: string[] = [];
    for (const rawLine of text.split("\n")) {
      const line = rawLine.trim();
      const gm = stripEmojiVariationSelectors(line).match(PUTTSIES_GRID_RE);
      if (gm) {
        squares = Array.from(gm[1]!)
          .map((e) => EMOJI_TO_CODE[e] ?? "W")
          .join("");
        grid.push(gm[1]!);
        break;
      }
    }

    const puzzleDate = getPuzzleDateFromEpoch(PUTTSIES_EPOCH, puzzleNumber);
    const baseLabel = strokes === 1 ? "1 stroke" : `${strokes} strokes`;
    const summaryLabel = toPar ? `${baseLabel} (${toPar})` : baseLabel;

    const base: NotationEncodeInput = {
      gameSlug: "puttsies",
      puzzleNumber,
      puzzleDate,
      score: strokes,
      maxScore: 54,
      won: true,
      summaryLabel,
      grid,
      metadata: {
        strokes,
        ...(toPar ? { toPar } : {}),
        ...(squares ? { squares } : {}),
      },
    };
    const notation = this.encodeNotation(base);
    if (!PUTTSIES_NOTATION_RE.test(notation)) return null;

    return {
      ...base,
      notation,
      notationVersion: 1,
    };
  },
};
