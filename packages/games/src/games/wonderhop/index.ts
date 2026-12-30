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

// daily-C6xMYytW.js: launchDate "2026-10-05" (#1, America/Montreal), epoch #0 = 2026-10-04
const WONDERHOP_EPOCH = "2026-10-04";

// Mode emojis & labels from texte-rsVli3cv.js (c=Sky/monter, a=Abyss/plonger, p=Past/passe, f=Future/futur)
const MODE_EMOJI_TO_CODE: Record<string, string> = {
  "☁": "c",
  "🌊": "a",
  "⏳": "p",
  "🔮": "f",
};
const MODE_CODE_TO_EMOJI: Record<string, string> = {
  c: "☁️",
  a: "🌊",
  p: "⏳",
  f: "🔮",
};
const MODE_CODE_TO_LABEL: Record<string, string> = {
  c: "Sky",
  a: "Abyss",
  p: "Past",
  f: "Future",
};

// Tier emojis from paliers-BNq2lYFo.js (100, 80, 60, 30, 10, 0 pts across 7 questions)
const TILE_TO_ASCII: Record<string, string> = {
  "⭐": "S",
  "🟩": "G",
  "🟨": "Y",
  "🟧": "O",
  "🟥": "R",
  "⬜": "W",
};
const ASCII_TO_TILE: Record<string, string> = {
  S: "⭐",
  G: "🟩",
  Y: "🟨",
  O: "🟧",
  R: "🟥",
  W: "⬜",
};

const HEADER_RE =
  /^Wonderhop\s+#((?:\d{1,3}(?:[,.'’ ]\d{3})+|\d+))\s*[·•⋅\-–—]\s*(?:(☁|🌊|⏳|🔮)\s+[^\d\n]+\s+)?((?:\d{1,3}(?:[,.'’ ]\d{3})+|\d+))\s*\/\s*((?:\d{1,3}(?:[,.'’ ]\d{3})+|\d+))\s*$/iu;
const SINGLE_ROW_RE = /^((?:⭐|🟩|🟨|🟧|🟥|⬜){5,10})\s*$/u;
const MULTI_ROW_RE =
  /^(☁|🌊|⏳|🔮)\s*(?:[^\s⭐🟩🟨🟧🟥⬜]+\s+)?((?:⭐|🟩|🟨|🟧|🟥|⬜){5,10})(?:\s+((?:\d{1,3}(?:[,.'’ ]\d{3})+|\d+)))?(?:\s*😢)?\s*$/u;

const NOTATION_SINGLE_RE = /^wh1:([capf])(\d+)\/(\d+):([SGYORW]{5,10})$/;
const NOTATION_MULTI_RE =
  /^wh([2-4]):(\d+)\/(\d+):([capf][SGYORW]{5,10}:\d+(?:\/[capf][SGYORW]{5,10}:\d+){1,3})$/;

function stripVS16(value: string): string {
  return value.replace(/\uFE0F/g, "");
}

function encodeTiles(raw: string): string {
  return [...stripVS16(raw)].map((ch) => TILE_TO_ASCII[ch] ?? "").join("");
}

function decodeTiles(ascii: string): string {
  return [...ascii].map((ch) => ASCII_TO_TILE[ch] ?? "").join("");
}

function formatSummary(score: number, maxScore: number, mode?: string): string {
  const base = `${score.toLocaleString("en-US")}/${maxScore.toLocaleString("en-US")}`;
  if (mode && MODE_CODE_TO_LABEL[mode]) {
    return `${MODE_CODE_TO_LABEL[mode]} ${base}`;
  }
  return base;
}

export const wonderhopGame: GameDefinition = {
  slug: "wonderhop",
  name: "Wonderhop",
  url: "https://wonderhop.io/",
  accentColor: "#f59e0b",
  icon: "☁️",
  description:
    "Give the answer everyone gives: or the rarest, oldest, or newest: in this daily survey trivia game.",
  direction: "higher_better",
  maxScore: 2800,
  epochDate: WONDERHOP_EPOCH,
  notationVersion: 1,
  resetUtcHour: 5,
  encodeNotation(parsed: NotationEncodeInput): string {
    const mode = typeof parsed.metadata?.mode === "string" ? parsed.metadata.mode : "";
    if (parsed.grid.length === 1 && mode && mode in MODE_CODE_TO_EMOJI) {
      const ascii = encodeTiles(parsed.grid[0]!);
      if (ascii.length < 5 || ascii.length > 10) return "";
      return `wh1:${mode}${Math.round(parsed.score)}/${Math.round(parsed.maxScore)}:${ascii}`;
    }
    const entries = parsed.metadata?.entries;
    if (Array.isArray(entries) && entries.length >= 2 && entries.length <= 4) {
      const parts: string[] = [];
      for (const e of entries) {
        if (
          !e ||
          typeof e !== "object" ||
          typeof (e as { mode?: unknown }).mode !== "string" ||
          typeof (e as { tiles?: unknown }).tiles !== "string" ||
          typeof (e as { score?: unknown }).score !== "number"
        ) {
          return "";
        }
        const { mode: m, tiles, score } = e as {
          mode: string;
          tiles: string;
          score: number;
        };
        if (!(m in MODE_CODE_TO_EMOJI) || !/^[SGYORW]{5,10}$/.test(tiles)) return "";
        parts.push(`${m}${tiles}:${Math.round(score)}`);
      }
      return `wh${parts.length}:${Math.round(parsed.score)}/${Math.round(parsed.maxScore)}:${parts.join("/")}`;
    }
    return "";
  },
  decodeNotation(notation: string, version = 1): DecodedScore | null {
    if (version !== 1) return null;
    const single = notation.match(NOTATION_SINGLE_RE);
    if (single) {
      const mode = single[1]!;
      const score = Number.parseInt(single[2]!, 10);
      const maxScore = Number.parseInt(single[3]!, 10);
      const tiles = single[4]!;
      return {
        summaryLabel: formatSummary(score, maxScore, mode),
        grid: [decodeTiles(tiles)],
        metadata: { mode, score, maxScore, tiles },
      };
    }
    const multi = notation.match(NOTATION_MULTI_RE);
    if (multi) {
      const score = Number.parseInt(multi[2]!, 10);
      const maxScore = Number.parseInt(multi[3]!, 10);
      const entries = multi[4]!.split("/").map((part) => {
        const em = part.match(/^([capf])([SGYORW]{5,10}):(\d+)$/)!;
        return {
          mode: em[1]!,
          tiles: em[2]!,
          score: Number.parseInt(em[3]!, 10),
        };
      });
      const grid = entries.map((e) => {
        const row = `${MODE_CODE_TO_EMOJI[e.mode]} ${decodeTiles(e.tiles)}`;
        return e.tiles === "W".repeat(e.tiles.length) && e.score === 0
          ? `${row} 😢`
          : `${row} ${e.score}`;
      });
      return {
        summaryLabel: formatSummary(score, maxScore),
        grid,
        metadata: { score, maxScore, entries },
      };
    }
    return null;
  },
  parse(rawText: string): ParsedScore | null {
    const text = normalizeShareText(rawText);
    const lines = text
      .split("\n")
      .map((l) => stripVS16(l.trim()))
      .filter(Boolean);
    const hIdx = lines.findIndex((l) => HEADER_RE.test(l));
    if (hIdx === -1) return null;
    const hm = lines[hIdx]!.match(HEADER_RE)!;
    const puzzleNumber = parseFormattedInt(hm[1]!);
    if (!Number.isFinite(puzzleNumber) || puzzleNumber <= 0) return null;

    const headerModeEmoji = hm[2];
    const score = parseFormattedInt(hm[3]!);
    const maxScore = parseFormattedInt(hm[4]!);
    if (!Number.isFinite(score) || !Number.isFinite(maxScore) || maxScore <= 0) {
      return null;
    }

    const bodyLines = lines.slice(hIdx + 1);
    const multiMatches: Array<{ mode: string; tiles: string; score: number }> = [];
    for (const line of bodyLines) {
      const mm = line.match(MULTI_ROW_RE);
      if (mm) {
        const mode = MODE_EMOJI_TO_CODE[mm[1]!];
        const tiles = encodeTiles(mm[2]!);
        const rowScore = mm[3] !== undefined ? parseFormattedInt(mm[3]) : 0;
        if (mode && tiles.length >= 5) {
          multiMatches.push({ mode, tiles, score: rowScore });
        }
      }
    }

    const puzzleDate = getPuzzleDateFromEpoch(WONDERHOP_EPOCH, puzzleNumber);
    if (multiMatches.length >= 2 && multiMatches.length <= 4) {
      const grid = multiMatches.map((e) => {
        const row = `${MODE_CODE_TO_EMOJI[e.mode]} ${decodeTiles(e.tiles)}`;
        return e.tiles === "W".repeat(e.tiles.length) && e.score === 0
          ? `${row} 😢`
          : `${row} ${e.score}`;
      });
      const base: NotationEncodeInput = {
        gameSlug: "wonderhop",
        puzzleNumber,
        puzzleDate,
        score,
        maxScore,
        won: score > 0,
        summaryLabel: formatSummary(score, maxScore),
        grid,
        metadata: { score, maxScore, entries: multiMatches },
      };
      const notation = this.encodeNotation(base);
      if (!NOTATION_MULTI_RE.test(notation)) return null;
      return { ...base, notation, notationVersion: 1 };
    }

    if (headerModeEmoji) {
      const mode = MODE_EMOJI_TO_CODE[headerModeEmoji];
      const rowLine = bodyLines.find((l) => SINGLE_ROW_RE.test(l));
      if (!mode || !rowLine) return null;
      const tiles = encodeTiles(rowLine);
      if (tiles.length < 5 || tiles.length > 10) return null;
      const base: NotationEncodeInput = {
        gameSlug: "wonderhop",
        puzzleNumber,
        puzzleDate,
        score,
        maxScore,
        won: score > 0,
        summaryLabel: formatSummary(score, maxScore, mode),
        grid: [decodeTiles(tiles)],
        metadata: { mode, score, maxScore, tiles },
      };
      const notation = this.encodeNotation(base);
      if (!NOTATION_SINGLE_RE.test(notation)) return null;
      return { ...base, notation, notationVersion: 1 };
    }

    return null;
  },
};
