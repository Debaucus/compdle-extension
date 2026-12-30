import { decodeTokenRows, encodeTokenRows } from "../../notation.js";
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

const TRAVLE_HEADER_RE =
  /^#?travle\s+#?((?:\d{1,3}(?:[,.'’ ]\d{3})+|\d+))\s+(?:\+(\d+)(?:\s+\((Perfect|\d+\s+hints?)\))?|\((\d+)\s+away(?:,\s*(\d+)\s+hints?)?\)(?:\s+\((\d+)\s+hints?\))?)/i;
const TRAVLE_ROW_RE = /^[✅🟩🟧🟨🟥⬛⬜]+$/u;
const TRAVLE_NOTATION_RE =
  /^([WX])(\d+)(p?)h(\d+):([CGOYRBW]+(?:\/[CGOYRBW]+)*)$/;
// Travle #1 launched on 2022-12-15, so puzzle #0 epoch is 2022-12-14
const TRAVLE_EPOCH = "2022-12-14";

const TRAVLE_TO_ASCII: Record<string, string> = {
  "✅": "C",
  "🟩": "G",
  "🟧": "O",
  "🟨": "Y",
  "🟥": "R",
  "⬛": "B",
  "⬜": "W",
};

const ASCII_TO_TRAVLE: Record<string, string> = {
  C: "✅",
  G: "🟩",
  O: "🟧",
  Y: "🟨",
  R: "🟥",
  B: "⬛",
  W: "⬜",
};

function sanitizeTravleRow(line: string): string {
  return line.replace(/\uFE0F/g, "").replace(/[ \t]+/g, "");
}

function summarizeTravle(
  won: boolean,
  value: number,
  perfect: boolean,
  hints: number,
): string {
  const hintLabel = `${hints} ${hints === 1 ? "hint" : "hints"}`;
  if (!won) {
    return hints > 0
      ? `X (${value} away, ${hintLabel})`
      : `X (${value} away)`;
  }
  if (perfect) return `+${value} (Perfect)`;
  return hints > 0 ? `+${value} (${hintLabel})` : `+${value}`;
}

export const travleGame: GameDefinition = {
  slug: "travle",
  name: "Travle",
  url: "https://travle.earth",
  accentColor: "#22c55e",
  icon: "🧭",
  description:
    "Connect the starting country to the destination country via land borders.",
  direction: "lower_better",
  maxScore: 10,
  epochDate: TRAVLE_EPOCH,
  notationVersion: 1,
  encodeNotation(parsed: NotationEncodeInput): string {
    const outcome = parsed.won ? "W" : "X";
    const val = parsed.won
      ? typeof parsed.metadata.extraGuesses === "number"
        ? parsed.metadata.extraGuesses
        : parsed.score
      : typeof parsed.metadata.away === "number"
        ? parsed.metadata.away
        : Math.max(1, parsed.score - 10);
    const pFlag = parsed.won && parsed.metadata.perfect === true ? "p" : "";
    const hints =
      typeof parsed.metadata.hints === "number" ? parsed.metadata.hints : 0;
    const cleanedGrid = parsed.grid.map(sanitizeTravleRow);
    const rows = encodeTokenRows(cleanedGrid, TRAVLE_TO_ASCII);
    return `${outcome}${Math.max(0, Math.round(val))}${pFlag}h${Math.max(0, Math.round(hints))}:${rows}`;
  },
  decodeNotation(notation: string, version = 1): DecodedScore | null {
    if (version !== 1) return null;
    const match = notation.match(TRAVLE_NOTATION_RE);
    if (!match) return null;

    const won = match[1] === "W";
    const val = Number.parseInt(match[2]!, 10);
    const perfect = won && match[3] === "p";
    const hints = Number.parseInt(match[4]!, 10);
    const grid = decodeTokenRows(match[5]!, ASCII_TO_TRAVLE);
    if (!grid) return null;

    return {
      summaryLabel: summarizeTravle(won, val, perfect, hints),
      grid,
      metadata: won
        ? { extraGuesses: val, perfect, hints }
        : { away: val, perfect: false, hints },
    };
  },
  parse(rawText: string): ParsedScore | null {
    const text = normalizeShareText(rawText);
    const lines = text.split("\n").map((line) => line.trim()).filter(Boolean);
    if (lines.length === 0) return null;

    let headerMatch: RegExpMatchArray | null = null;
    let headerIdx = -1;
    for (let i = 0; i < lines.length; i++) {
      const m = lines[i]?.match(TRAVLE_HEADER_RE);
      if (m) {
        headerMatch = m;
        headerIdx = i;
        break;
      }
    }
    if (!headerMatch || headerIdx === -1) return null;

    const puzzleNumber = parseFormattedInt(headerMatch[1]!);

    let won = false;
    let score = 0;
    let perfect = false;
    let hints = 0;
    let metadata: Record<string, unknown>;
    let summaryLabel: string;

    if (headerMatch[2] !== undefined) {
      won = true;
      const extraGuesses = Number.parseInt(headerMatch[2], 10);
      score = extraGuesses;
      const tag = headerMatch[3]?.trim();
      perfect = tag?.toLowerCase() === "perfect";
      const hintMatch = tag?.match(/^(\d+)\s+hints?$/i);
      hints = hintMatch ? Number.parseInt(hintMatch[1]!, 10) : 0;
      metadata = { extraGuesses, perfect, hints };
      summaryLabel = summarizeTravle(true, extraGuesses, perfect, hints);
    } else if (headerMatch[4] !== undefined) {
      won = false;
      const away = Number.parseInt(headerMatch[4], 10);
      score = 10 + away;
      perfect = false;
      const rawHints = headerMatch[5] ?? headerMatch[6];
      hints = rawHints ? Number.parseInt(rawHints, 10) : 0;
      metadata = { away, perfect: false, hints };
      summaryLabel = summarizeTravle(false, away, false, hints);
    } else {
      return null;
    }

    const grid = lines
      .slice(headerIdx + 1)
      .map(sanitizeTravleRow)
      .filter((line) => TRAVLE_ROW_RE.test(line));
    if (grid.length === 0) return null;

    const base: NotationEncodeInput = {
      gameSlug: "travle",
      puzzleNumber,
      puzzleDate: getPuzzleDateFromEpoch(TRAVLE_EPOCH, puzzleNumber),
      score,
      maxScore: 10,
      won,
      summaryLabel,
      grid,
      metadata,
    };
    const notation = this.encodeNotation(base);
    if (!TRAVLE_NOTATION_RE.test(notation)) return null;

    return {
      ...base,
      notation,
      notationVersion: 1,
    };
  },
};
