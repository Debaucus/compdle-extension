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

const WORLDLE_HEADER_RE =
  /^#?Worldle\s+#?((?:\d{1,3}(?:[,.'’ ]\d{3})+|\d+))(?:\s+\((\d{2})\.(\d{2})\.(\d{4})\))?\s+([1-6X😛])\/6(?:\s+\((\d{1,3})%\))?/iu;
const WORLDLE_STRIPPED_ROW_RE = /^[🟩🟨⬜⬛]{5}[⬆↗➡↘⬇↙⬅↖🎉🛟]$/u;
const WORLDLE_NOTATION_RE =
  /^([1-6XT])(?:p(\d{1,3}))?:([GYWB]{5}[UERSDLANPF](?:\/[GYWB]{5}[UERSDLANPF])*)$/;
// Worldle #1 launched on 2022-01-22, so puzzle #0 epoch is 2022-01-21
const WORLDLE_EPOCH = "2022-01-21";

const WORLDLE_TO_ASCII: Record<string, string> = {
  "🟩": "G",
  "🟨": "Y",
  "⬜": "W",
  "⬛": "B",
  "⬆": "U",
  "↗": "E",
  "➡": "R",
  "↘": "S",
  "⬇": "D",
  "↙": "L",
  "⬅": "A",
  "↖": "N",
  "🎉": "P",
  "🛟": "F",
};

const ASCII_TO_WORLDLE: Record<string, string> = {
  G: "🟩",
  Y: "🟨",
  W: "⬜",
  B: "⬛",
  U: "⬆️",
  E: "↗️",
  R: "➡️",
  S: "↘️",
  D: "⬇️",
  L: "↙️",
  A: "⬅️",
  N: "↖️",
  P: "🎉",
  F: "🛟",
};

function sanitizeWorldleRow(line: string): string {
  return line.replace(/\uFE0F/g, "").replace(/[ \t]+/g, "");
}

function parseDotIsoDate(day: string, month: string, year: string): string | null {
  const y = Number(year);
  const m = Number(month);
  const d = Number(day);
  const dt = new Date(Date.UTC(y, m - 1, d));
  if (
    dt.getUTCFullYear() !== y ||
    dt.getUTCMonth() !== m - 1 ||
    dt.getUTCDate() !== d
  ) {
    return null;
  }
  return dt.toISOString().slice(0, 10);
}

export const worldleGame: GameDefinition = {
  slug: "worldle",
  name: "Worldle",
  url: "https://worldle.teuteuf.fr",
  accentColor: "#10b981",
  icon: "🗺️",
  description: "Guess the country or territory from its silhouette in 6 tries.",
  direction: "lower_better",
  maxScore: 6,
  epochDate: WORLDLE_EPOCH,
  notationVersion: 1,
  encodeNotation(parsed: NotationEncodeInput): string {
    const outcome = parsed.won
      ? String(parsed.score)
      : parsed.metadata.lifesaver
        ? "T"
        : "X";
    const pct =
      typeof parsed.metadata.percentage === "number"
        ? `p${Math.max(0, Math.min(100, Math.round(parsed.metadata.percentage)))}`
        : "";
    const cleanedGrid = parsed.grid.map(sanitizeWorldleRow);
    const rows = encodeTokenRows(cleanedGrid, WORLDLE_TO_ASCII);
    return `${outcome}${pct}:${rows}`;
  },
  decodeNotation(notation: string, version = 1): DecodedScore | null {
    if (version !== 1) return null;
    const match = notation.match(WORLDLE_NOTATION_RE);
    if (!match) return null;
    const isLifesaver = match[1] === "T";
    const rawAttempts = isLifesaver ? "😛" : match[1]!;
    const rawPct = match[2];
    const grid = decodeTokenRows(match[3]!, ASCII_TO_WORLDLE);
    if (!grid) return null;
    const metadata: Record<string, unknown> = {};
    if (rawPct !== undefined) {
      metadata.percentage = Number.parseInt(rawPct, 10);
    }
    if (isLifesaver) {
      metadata.lifesaver = true;
    }
    return {
      summaryLabel: `${rawAttempts}/6`,
      grid,
      metadata,
    };
  },
  parse(rawText: string): ParsedScore | null {
    const text = normalizeShareText(rawText);
    const lines = text.split("\n").map((line) => line.trim()).filter(Boolean);
    if (lines.length === 0) return null;

    let headerMatch: RegExpMatchArray | null = null;
    let headerIdx = -1;
    for (let i = 0; i < lines.length; i++) {
      const m = lines[i]?.match(WORLDLE_HEADER_RE);
      if (m) {
        headerMatch = m;
        headerIdx = i;
        break;
      }
    }
    if (!headerMatch || headerIdx === -1) return null;

    const puzzleNumber = parseFormattedInt(headerMatch[1]!);
    const headerDate =
      headerMatch[2] && headerMatch[3] && headerMatch[4]
        ? parseDotIsoDate(headerMatch[2], headerMatch[3], headerMatch[4])
        : null;
    const puzzleDate =
      headerDate ?? getPuzzleDateFromEpoch(WORLDLE_EPOCH, puzzleNumber);

    const rawAttempts =
      headerMatch[5] === "😛" ? "😛" : headerMatch[5]!.toUpperCase();
    const isLifesaver = rawAttempts === "😛";
    const won = rawAttempts !== "X" && !isLifesaver;
    const score = won ? Number.parseInt(rawAttempts, 10) : 7;
    const percentage =
      headerMatch[6] !== undefined
        ? Number.parseInt(headerMatch[6], 10)
        : undefined;

    const grid: string[] = [];
    for (const line of lines.slice(headerIdx + 1)) {
      const stripped = sanitizeWorldleRow(line);
      if (!WORLDLE_STRIPPED_ROW_RE.test(stripped)) continue;
      const encoded = encodeTokenRows([stripped], WORLDLE_TO_ASCII);
      const canonical = decodeTokenRows(encoded, ASCII_TO_WORLDLE);
      if (canonical && canonical.length === 1) {
        grid.push(canonical[0]!);
      }
    }
    if (grid.length === 0) return null;

    const metadata: Record<string, unknown> = {};
    if (percentage !== undefined) metadata.percentage = percentage;
    if (isLifesaver) metadata.lifesaver = true;

    const base: NotationEncodeInput = {
      gameSlug: "worldle",
      puzzleNumber,
      puzzleDate,
      score,
      maxScore: 6,
      won,
      summaryLabel: `${rawAttempts}/6`,
      grid,
      metadata,
    };
    const notation = this.encodeNotation(base);
    if (!WORLDLE_NOTATION_RE.test(notation)) return null;

    return {
      ...base,
      notation,
      notationVersion: 1,
    };
  },
};
