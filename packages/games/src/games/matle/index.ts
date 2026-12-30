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

// Launched Feb/Mar 2025
const MATLE_EPOCH = "2025-02-28";

const MATLE_HEADER_RE =
  /(?:I\s+solved\s+)?MATLE\s+#((?:\d{1,3}(?:[,.'’ ]\d{3})+|\d+))(?:\s+in)?\s+([1-9X])\/([1-9]\d?)(?:\s+attempts!?)?/i;
const MATLE_SQUARE_LINE_RE = /^(?:(?:🟩|🟨|⬛|⬜)+\s*)+$/u;
const MATLE_NOTATION_RE = /^mt([1-9X])\/(\d{1,2})(?::([GYBW\s]{1,40}))?$/;

const EMOJI_TO_CODE: Record<string, string> = {
  "🟩": "G",
  "🟨": "Y",
  "⬛": "B",
  "⬜": "W",
};

const CODE_TO_EMOJI: Record<string, string> = {
  G: "🟩",
  Y: "🟨",
  B: "⬛",
  W: "⬜",
};

export const matleGame: GameDefinition = {
  slug: "matle",
  name: "Matle",
  url: "https://www.matle.io/",
  accentColor: "#a26ad1",
  icon: "♛",
  description:
    "Place the missing chess pieces to reconstruct a real checkmate position in 5 tries.",
  direction: "lower_better",
  maxScore: 5,
  epochDate: MATLE_EPOCH,
  notationVersion: 1,
  encodeNotation(parsed: NotationEncodeInput): string {
    const maxScore = Math.round(parsed.maxScore || 5);
    const head = parsed.won ? String(Math.round(parsed.score)) : "X";
    if (!/^[1-9X]$/.test(head) || maxScore < 1 || maxScore > 20) return "";
    const row =
      typeof parsed.metadata?.tiles === "string"
        ? parsed.metadata.tiles.replace(/[^GYBW]/g, "")
        : "";
    return row ? `mt${head}/${maxScore}:${row}` : `mt${head}/${maxScore}`;
  },
  decodeNotation(notation: string, version = 1): DecodedScore | null {
    if (version !== 1) return null;
    const match = notation.match(MATLE_NOTATION_RE);
    if (!match) return null;
    const head = match[1]!;
    const maxScore = Number.parseInt(match[2]!, 10);
    if (!Number.isFinite(maxScore) || maxScore < 1 || maxScore > 20) return null;
    const won = head !== "X";
    const attempts = won ? Number.parseInt(head, 10) : maxScore;
    if (won && (attempts < 1 || attempts > maxScore)) return null;
    const tiles = (match[3] ?? "").replace(/\s+/g, "");
    const grid = tiles
      ? [[...tiles].map((c) => CODE_TO_EMOJI[c] ?? "⬛").join("")]
      : [];
    return {
      summaryLabel: won ? `${attempts}/${maxScore}` : `X/${maxScore}`,
      grid,
      metadata: { won, attempts, maxScore, ...(tiles ? { tiles } : {}) },
    };
  },
  parse(rawText: string): ParsedScore | null {
    const text = normalizeShareText(rawText);
    const headerMatch = text.match(MATLE_HEADER_RE);
    if (!headerMatch) return null;

    const puzzleNumber = parseFormattedInt(headerMatch[1]!);
    const token = headerMatch[2]!.toUpperCase();
    const maxScore = Number.parseInt(headerMatch[3]!, 10);
    if (
      !Number.isFinite(puzzleNumber) ||
      puzzleNumber <= 0 ||
      !Number.isFinite(maxScore) ||
      maxScore < 1 ||
      maxScore > 20
    ) {
      return null;
    }

    const won = token !== "X";
    const score = won ? Number.parseInt(token, 10) : maxScore + 1;
    if (won && (score < 1 || score > maxScore)) return null;

    let tiles = "";
    for (const rawLine of stripEmojiVariationSelectors(text).split("\n")) {
      const line = rawLine.trim();
      if (MATLE_SQUARE_LINE_RE.test(line)) {
        tiles = Array.from(line.replace(/\s+/g, ""))
          .map((e) => EMOJI_TO_CODE[e] ?? "")
          .join("");
        break;
      }
    }

    const grid = tiles
      ? [[...tiles].map((c) => CODE_TO_EMOJI[c] ?? "⬛").join("")]
      : [];
    const puzzleDate = getPuzzleDateFromEpoch(MATLE_EPOCH, puzzleNumber);
    const base: NotationEncodeInput = {
      gameSlug: "matle",
      puzzleNumber,
      puzzleDate,
      score,
      maxScore,
      won,
      summaryLabel: won ? `${score}/${maxScore}` : `X/${maxScore}`,
      grid,
      metadata: { won, attempts: won ? score : maxScore, maxScore, ...(tiles ? { tiles } : {}) },
    };
    const notation = this.encodeNotation(base);
    if (!MATLE_NOTATION_RE.test(notation)) return null;

    return {
      ...base,
      notation,
      notationVersion: 1,
    };
  },
};
