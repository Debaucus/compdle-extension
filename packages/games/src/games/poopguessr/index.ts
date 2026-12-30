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

// poopguessr.com/js/app.js: EPOCH = "2026-06-01" (day #1), epoch #0 = 2026-05-31
const EPOCH = "2026-05-31";

const HEADER_RE = /^💩\s*Poopguessr\s+#((?:\d{1,3}(?:[,.'’ ]\d{3})+|\d+))\s+([1-6X])\/6\s*$/imu;
const ROW_RE = /^(?:(?:🟩|🟨|🟥)\uFE0F?){5}$/u;
const NOTATION_RE = /^ppg([1-6X])\/6:([GYR]{5}(?:\/[GYR]{5}){0,5})$/;

const EMOJI_TO_ASCII: Record<string, string> = {
  "🟩": "G",
  "🟨": "Y",
  "🟥": "R",
};
const ASCII_TO_EMOJI: Record<string, string> = {
  G: "🟩",
  Y: "🟨",
  R: "🟥",
};

function rowToAscii(row: string): string {
  return [...row.replace(/\uFE0F/g, "")]
    .map((ch) => EMOJI_TO_ASCII[ch] ?? "")
    .join("");
}

export const poopguessrGame: GameDefinition = {
  slug: "poopguessr",
  name: "Poopguessr",
  url: "https://poopguessr.com/",
  accentColor: "#92400e",
  icon: "💩",
  description:
    "Identify the daily wild animal from a photo of its droppings in six guesses.",
  direction: "lower_better",
  maxScore: 6,
  epochDate: EPOCH,
  notationVersion: 1,
  encodeNotation(parsed: NotationEncodeInput): string {
    const tag = parsed.won ? String(Math.round(parsed.score)) : "X";
    if (!/^[1-6X]$/.test(tag)) return "";
    const rows = parsed.grid.map(rowToAscii).filter((r) => r.length === 5);
    if (rows.length === 0 || rows.length > 6) return "";
    return `ppg${tag}/6:${rows.join("/")}`;
  },
  decodeNotation(notation: string, version = 1): DecodedScore | null {
    if (version !== 1) return null;
    const m = notation.match(NOTATION_RE);
    if (!m) return null;
    const won = m[1] !== "X";
    const guesses = won ? Number.parseInt(m[1]!, 10) : 7;
    const rows = m[2]!
      .split("/")
      .map((r) => [...r].map((ch) => ASCII_TO_EMOJI[ch] ?? "").join(""));
    return {
      summaryLabel: `${m[1]}/6`,
      grid: rows,
      metadata: { won, guesses },
    };
  },
  parse(rawText: string): ParsedScore | null {
    const text = normalizeShareText(rawText);
    const hm = text.match(HEADER_RE);
    if (!hm) return null;

    const puzzleNumber = parseFormattedInt(hm[1]!);
    if (!Number.isFinite(puzzleNumber) || puzzleNumber <= 0) return null;
    const won = hm[2] !== "X";
    const score = won ? Number.parseInt(hm[2]!, 10) : 7;

    const gridAscii = text
      .split("\n")
      .map((l) => l.trim())
      .filter((l) => ROW_RE.test(l))
      .map(rowToAscii);
    if (gridAscii.length === 0 || gridAscii.length > 6) return null;
    const canonicalGrid = gridAscii.map((r) =>
      [...r].map((ch) => ASCII_TO_EMOJI[ch] ?? "").join(""),
    );

    const base: NotationEncodeInput = {
      gameSlug: "poopguessr",
      puzzleNumber,
      puzzleDate: getPuzzleDateFromEpoch(EPOCH, puzzleNumber),
      score,
      maxScore: 6,
      won,
      summaryLabel: `${hm[2]}/6`,
      grid: canonicalGrid,
      metadata: { won, guesses: score },
    };
    const notation = this.encodeNotation(base);
    if (!NOTATION_RE.test(notation)) return null;
    return { ...base, notation, notationVersion: 1 };
  },
};
