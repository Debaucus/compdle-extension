import { normalizeShareText } from "../../normalize.js";
import type {
  DecodedScore,
  GameDefinition,
  NotationEncodeInput,
  ParsedScore,
} from "../../types.js";

// Verified against live dentotino.com Weakdle bundle: earliest date branch is 2024-03-19
const WEAKDLE_EPOCH = "2024-03-19";

const HEADER_RE = /^Weakdle\s+(\d{4}-\d{2}-\d{2})\s*$/im;
const ROW_RE = /^[⚪🟣🟢][⬜🟨🟩]{5}$/u;
const NOTATION_RE = /^wkd([1-6X]):([wpg][WYG]{5}(?:\/[wpg][WYG]{5}){0,5})$/;

const CIRCLE_TO_ASCII: Record<string, string> = {
  "⚪": "w",
  "🟣": "p",
  "🟢": "g",
};
const ASCII_TO_CIRCLE: Record<string, string> = {
  w: "⚪",
  p: "🟣",
  g: "🟢",
};
const SQ_TO_ASCII: Record<string, string> = {
  "⬜": "W",
  "🟨": "Y",
  "🟩": "G",
};
const ASCII_TO_SQ: Record<string, string> = {
  W: "⬜",
  Y: "🟨",
  G: "🟩",
};

function rowToAscii(line: string): string {
  const chars = [...line.replace(/\uFE0F/g, "")];
  if (chars.length !== 6) return "";
  const c = CIRCLE_TO_ASCII[chars[0]!];
  if (!c) return "";
  let out = c;
  for (let i = 1; i < 6; i++) {
    const s = SQ_TO_ASCII[chars[i]!];
    if (!s) return "";
    out += s;
  }
  return out;
}

function asciiToRow(code: string): string {
  const c = ASCII_TO_CIRCLE[code[0]!] ?? "⚪";
  let out = c;
  for (let i = 1; i < code.length; i++) {
    out += ASCII_TO_SQ[code[i]!] ?? "⬜";
  }
  return out;
}

export const weakdleGame: GameDefinition = {
  slug: "weakdle",
  name: "Weakdle",
  url: "https://dentotino.com/weakdle",
  accentColor: "#ec4899",
  icon: "🟣",
  description:
    "Guess the daily Pokémon type combination from 5 attacking-type effectiveness clues in up to 6 tries.",
  direction: "lower_better",
  maxScore: 6,
  epochDate: WEAKDLE_EPOCH,
  notationVersion: 1,
  encodeNotation(parsed: NotationEncodeInput): string {
    const asciiRows = (parsed.grid ?? []).map(rowToAscii);
    if (asciiRows.length < 1 || asciiRows.length > 6 || asciiRows.some((r) => r.length !== 6)) {
      return "";
    }
    const tag = parsed.won ? String(asciiRows.length) : "X";
    return `wkd${tag}:${asciiRows.join("/")}`;
  },
  decodeNotation(notation: string, version = 1): DecodedScore | null {
    if (version !== 1) return null;
    const m = notation.match(NOTATION_RE);
    if (!m) return null;
    const won = m[1] !== "X";
    const asciiRows = m[2]!.split("/");
    return {
      summaryLabel: won ? `${m[1]}/6` : "X/6",
      grid: asciiRows.map(asciiToRow),
      metadata: { won },
    };
  },
  parse(rawText: string): ParsedScore | null {
    const text = normalizeShareText(rawText);
    const hm = text.match(HEADER_RE);
    if (!hm) return null;

    const puzzleDate = hm[1]!;
    const puzzleNumber = Number.parseInt(puzzleDate.replace(/-/g, ""), 10);
    const asciiRows = text
      .split("\n")
      .map((l) => l.trim().replace(/\uFE0F/g, ""))
      .filter((l) => ROW_RE.test(l))
      .map(rowToAscii)
      .filter(Boolean);
    if (asciiRows.length < 1 || asciiRows.length > 6) return null;

    const last = asciiRows[asciiRows.length - 1]!;
    const won = last.startsWith("g");
    const score = won ? asciiRows.length : 7;

    const base: NotationEncodeInput = {
      gameSlug: "weakdle",
      puzzleNumber,
      puzzleDate,
      score,
      maxScore: 6,
      won,
      summaryLabel: won ? `${score}/6` : "X/6",
      grid: asciiRows.map(asciiToRow),
      metadata: { won },
    };
    const notation = this.encodeNotation(base);
    if (!NOTATION_RE.test(notation)) return null;
    return { ...base, notation, notationVersion: 1 };
  },
};
