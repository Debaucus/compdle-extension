import { normalizeShareText } from "../../normalize.js";
import type {
  DecodedScore,
  GameDefinition,
  NotationEncodeInput,
  ParsedScore,
} from "../../types.js";

const ZOOMOUT_EPOCH = "2023-01-01";

const HEADER_RE =
  /^🔎?\s*ZoomOut\s+(\d{4}-\d{2}-\d{2}):\s*([🟩🟧🟥⬛]{5})(?:\s+(😭|😩|🤓|😎|😊|😀|🥵))?/imu;
const NOTATION_RE = /^zmo([1-5X])(o?):([GORB]{5})$/;

const EMOJI_TO_ASCII: Record<string, string> = {
  "🟩": "G",
  "🟧": "O",
  "🟥": "R",
  "⬛": "B",
};
const ASCII_TO_EMOJI: Record<string, string> = {
  G: "🟩",
  O: "🟧",
  R: "🟥",
  B: "⬛",
};
const SCORE_EMOJIS = ["😭", "🤓", "😎", "😊", "😀", "🥵"];

function rowToAscii(line: string): string {
  return [...line.replace(/\uFE0F/g, "")]
    .map((ch) => EMOJI_TO_ASCII[ch] ?? "")
    .join("");
}

function asciiToRow(code: string): string {
  return [...code].map((ch) => ASCII_TO_EMOJI[ch] ?? "⬛").join("");
}

export const zoomoutGame: GameDefinition = {
  slug: "zoomout",
  name: "ZoomOut",
  url: "https://zoomout.videoludid.com/",
  accentColor: "#f59e0b",
  icon: "🔎",
  description:
    "Identify the daily video game from a zoomed-in screenshot detail in up to 5 attempts.",
  direction: "lower_better",
  maxScore: 5,
  epochDate: ZOOMOUT_EPOCH,
  notationVersion: 1,
  encodeNotation(parsed: NotationEncodeInput): string {
    const ascii = rowToAscii(parsed.grid?.[0] ?? "");
    if (ascii.length !== 5) return "";
    const tag = parsed.won ? String(Math.round(parsed.score)) : "X";
    const overlap = !parsed.won && parsed.metadata?.overlapLoss === true ? "o" : "";
    return `zmo${tag}${overlap}:${ascii}`;
  },
  decodeNotation(notation: string, version = 1): DecodedScore | null {
    if (version !== 1) return null;
    const m = notation.match(NOTATION_RE);
    if (!m) return null;
    const won = m[1] !== "X";
    const overlapLoss = m[2] === "o";
    return {
      summaryLabel: won ? `${m[1]}/5` : "X/5",
      grid: [asciiToRow(m[3]!)],
      metadata: { won, overlapLoss },
    };
  },
  parse(rawText: string): ParsedScore | null {
    const text = normalizeShareText(rawText);
    const hm = text.match(HEADER_RE);
    if (!hm) return null;

    const puzzleDate = hm[1]!;
    const puzzleNumber = Number.parseInt(puzzleDate.replace(/-/g, ""), 10);
    const ascii = rowToAscii(hm[2]!);
    if (ascii.length !== 5) return null;

    const winIdx = ascii.indexOf("G");
    const won = winIdx !== -1;
    const score = won ? winIdx + 1 : 6;
    const overlapLoss = !won && (hm[3] === "😩" || ascii.endsWith("O"));

    const base: NotationEncodeInput = {
      gameSlug: "zoomout",
      puzzleNumber,
      puzzleDate,
      score,
      maxScore: 5,
      won,
      summaryLabel: won ? `${score}/5` : "X/5",
      grid: [asciiToRow(ascii)],
      metadata: { won, overlapLoss },
    };
    const notation = this.encodeNotation(base);
    if (!NOTATION_RE.test(notation)) return null;
    return { ...base, notation, notationVersion: 1 };
  },
};

export function zoomoutResultEmoji(score: number, won: boolean, overlapLoss: boolean): string {
  if (!won) return overlapLoss ? "😩" : "😭";
  return SCORE_EMOJIS[score] ?? "😀";
}
