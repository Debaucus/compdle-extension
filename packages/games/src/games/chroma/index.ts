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

// From source: startDate = 2024-10-21, daysBetween = diff + 1, Challenge = daysBetween + 1 -> #0 epoch is 2024-10-19
const CHROMA_EPOCH = "2024-10-19";

const CHROMA_HEADER_RE = /^#Chroma\s*\n\s*Challenge\s+((?:\d{1,3}(?:[,.'’ ]\d{3})+|\d+))\b/im;
const CHROMA_ITEM_RE = /^(✅|❌)\s+/u;
const CHROMA_NOTATION_RE = /^ch([0-5])\/([1-5]):([GX]{1,5})$/;

export const chromaGame: GameDefinition = {
  slug: "chroma",
  name: "Chroma",
  url: "https://robson.plus/chroma/",
  accentColor: "#f97316",
  icon: "🌈",
  description:
    "Identify five real-world colors from their names across daily hue-matching rounds.",
  direction: "higher_better",
  maxScore: 5,
  epochDate: CHROMA_EPOCH,
  notationVersion: 1,
  encodeNotation(parsed: NotationEncodeInput): string {
    const marks =
      typeof parsed.metadata?.marks === "string"
        ? parsed.metadata.marks.replace(/[^GX]/g, "")
        : "";
    if (marks.length < 1 || marks.length > 5) return "";
    const score = [...marks].filter((c) => c === "G").length;
    return `ch${score}/${marks.length}:${marks}`;
  },
  decodeNotation(notation: string, version = 1): DecodedScore | null {
    if (version !== 1) return null;
    const match = notation.match(CHROMA_NOTATION_RE);
    if (!match) return null;
    const score = Number.parseInt(match[1]!, 10);
    const total = Number.parseInt(match[2]!, 10);
    const marks = match[3]!;
    if (marks.length !== total) return null;
    const row = [...marks].map((c) => (c === "G" ? "✅" : "❌")).join("");
    return {
      summaryLabel: `${score}/${total}`,
      grid: [row],
      metadata: { score, total, marks },
    };
  },
  parse(rawText: string): ParsedScore | null {
    const text = normalizeShareText(rawText);
    const headerMatch = text.match(CHROMA_HEADER_RE);
    if (!headerMatch) return null;
    const puzzleNumber = parseFormattedInt(headerMatch[1]!);
    if (!Number.isFinite(puzzleNumber) || puzzleNumber <= 0) return null;

    const marksArr: string[] = [];
    for (const rawLine of text.split("\n")) {
      const line = rawLine.trim();
      const im = line.match(CHROMA_ITEM_RE);
      if (im) marksArr.push(im[1] === "✅" ? "G" : "X");
    }
    if (marksArr.length < 1 || marksArr.length > 5) return null;

    const marks = marksArr.join("");
    const score = marksArr.filter((c) => c === "G").length;
    const total = marksArr.length;
    const puzzleDate = getPuzzleDateFromEpoch(CHROMA_EPOCH, puzzleNumber);
    const base: NotationEncodeInput = {
      gameSlug: "chroma",
      puzzleNumber,
      puzzleDate,
      score,
      maxScore: total,
      won: score > 0,
      summaryLabel: `${score}/${total}`,
      grid: [marksArr.map((c) => (c === "G" ? "✅" : "❌")).join("")],
      metadata: { score, total, marks },
    };
    const notation = this.encodeNotation(base);
    if (!CHROMA_NOTATION_RE.test(notation)) return null;

    return {
      ...base,
      notation,
      notationVersion: 1,
    };
  },
};
