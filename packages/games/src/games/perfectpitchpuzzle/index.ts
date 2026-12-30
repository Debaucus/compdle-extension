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

// perfectpitchpuzzle.com bundle: m = new Date("2023-08-05"), (differenceInDays(today, m) - 1) -> #1 = 2023-08-06
const EPOCH = "2023-08-05";

const HEADER_RE =
  /^Perfect\s+Pitch\s+Puzzle\s*-\s*Song\s+#((?:\d{1,3}(?:[,.'’ ]\d{3})+|\d+))\s+([1-6X])\/6(?:\s+in\s+(EASY|HARD)\s+mode)?\s*-\s*(.+?)\s*🎵\s*(🏅)?(🥇)?\s*$/imu;
const ROW_RE = /^(?:(?:🟩|🟨|⬛)\uFE0F?){6,8}$/u;
const NOTATION_RE =
  /^ppp([1-6X])\/6(?::([nh])([m]?):([pvfcgblo]))?:([GYB]{6,8}(?:\/[GYB]{6,8})*)$/;

const EMOJI_TO_ASCII: Record<string, string> = {
  "🟩": "G",
  "🟨": "Y",
  "⬛": "B",
};
const ASCII_TO_EMOJI: Record<string, string> = {
  G: "🟩",
  Y: "🟨",
  B: "⬛",
};

const INST_TO_CODE: Record<string, string> = {
  piano: "p",
  violin: "v",
  "french horn": "f",
  choir: "c",
  guitar: "g",
  "bird tweet": "b",
  flute: "l",
  ocarina: "o",
};
const CODE_TO_INST: Record<string, string> = {
  p: "Piano 🎹",
  v: "Violin 🎻",
  f: "French Horn 📯",
  c: "Choir 🎤",
  g: "Guitar 🎸",
  b: "Bird Tweet 🐦 (extra points)",
  l: "Flute 🌬️",
  o: "Ocarina 🥔",
};

function rowToAscii(row: string): string {
  return [...row.replace(/\uFE0F/g, "")]
    .map((ch) => EMOJI_TO_ASCII[ch] ?? "")
    .join("");
}

function instrumentCode(label: string): string {
  const lower = label.toLowerCase();
  for (const [k, v] of Object.entries(INST_TO_CODE)) {
    if (lower.includes(k)) return v;
  }
  return "p";
}

export const perfectpitchpuzzleGame: GameDefinition = {
  slug: "perfectpitchpuzzle",
  name: "Perfect Pitch Puzzle",
  url: "https://www.perfectpitchpuzzle.com/",
  accentColor: "#f59e0b",
  icon: "🎹",
  description:
    "Identify the notes of a daily mystery melody by ear in six guesses.",
  direction: "lower_better",
  maxScore: 6,
  epochDate: EPOCH,
  notationVersion: 1,
  encodeNotation(parsed: NotationEncodeInput): string {
    const tag = parsed.won ? String(Math.round(parsed.score)) : "X";
    if (!/^[1-6X]$/.test(tag)) return "";
    const rows = parsed.grid.map(rowToAscii).filter((r) => r.length >= 6 && r.length <= 8);
    if (rows.length === 0) return "";
    const diff = parsed.metadata?.difficulty === "hard" ? "h" : "n";
    const medal = parsed.metadata?.noHints === true ? "m" : "";
    const inst =
      typeof parsed.metadata?.instrumentCode === "string" &&
      CODE_TO_INST[parsed.metadata.instrumentCode]
        ? parsed.metadata.instrumentCode
        : "p";
    return `ppp${tag}/6:${diff}${medal}:${inst}:${rows.join("/")}`;
  },
  decodeNotation(notation: string, version = 1): DecodedScore | null {
    if (version !== 1) return null;
    const m = notation.match(NOTATION_RE);
    if (!m) return null;
    const won = m[1] !== "X";
    const guesses = won ? Number.parseInt(m[1]!, 10) : 7;
    const difficulty = m[2] === "h" ? "hard" : "normal";
    const noHints = m[3] === "m";
    const instCode = m[4] ?? "p";
    const rows = m[5]!
      .split("/")
      .map((r) => [...r].map((ch) => ASCII_TO_EMOJI[ch] ?? "").join(""));
    return {
      summaryLabel: `${m[1]}/6`,
      grid: rows,
      metadata: {
        won,
        guesses,
        difficulty,
        noHints,
        instrumentCode: instCode,
        instrument: CODE_TO_INST[instCode] ?? "Piano 🎹",
      },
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
    if (won && (score < 1 || score > 6)) return null;

    const difficulty =
      hm[3]?.toUpperCase() === "HARD"
        ? "hard"
        : hm[3]?.toUpperCase() === "EASY"
          ? "easy"
          : "normal";
    const instCode = instrumentCode(hm[4] ?? "Piano");
    const noHints = Boolean(hm[5]);

    const gridLines = text
      .split("\n")
      .map((l) => l.trim())
      .filter((l) => ROW_RE.test(l));
    if (gridLines.length === 0 || gridLines.length > 8) return null;
    const canonicalGrid = gridLines.map((l) =>
      [...rowToAscii(l)].map((ch) => ASCII_TO_EMOJI[ch] ?? "").join(""),
    );

    const base: NotationEncodeInput = {
      gameSlug: "perfectpitchpuzzle",
      puzzleNumber,
      puzzleDate: getPuzzleDateFromEpoch(EPOCH, puzzleNumber),
      score,
      maxScore: 6,
      won,
      summaryLabel: won ? `${score}/6` : "X/6",
      grid: canonicalGrid,
      metadata: {
        won,
        guesses: score,
        difficulty,
        noHints,
        instrumentCode: instCode,
        instrument: CODE_TO_INST[instCode] ?? "Piano 🎹",
      },
    };
    const notation = this.encodeNotation(base);
    if (!NOTATION_RE.test(notation)) return null;
    return { ...base, notation, notationVersion: 1 };
  },
};
