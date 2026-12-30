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

// out.js: v2 = new Date(2022, 5, 4) => puzzle #0 epoch is 2022-06-04
const LOCATLE_EPOCH = "2022-06-04";

const WIN_HEADER_RE = /^Locatle\s+#((?:\d{1,3}(?:[,.'’ ]\d{3})+|\d+))\s+with\s+(\d+)\s+guess(?:es)?\.\s*$/im;
const LOSS_HEADER_RE = /^Locatle\s+#((?:\d{1,3}(?:[,.'’ ]\d{3})+|\d+))\.\s+Game\s+was\s+lost\.\s*$/im;
const DIST_LINE_RE = /^((?:\d{1,3}(?:[,.'’ ]\d{3})+|\d+))\s*(km|miles)(?:\s+(?:🎉|❌))?\s*$/i;
const NOTATION_RE = /^lc(\d|X)([km]):(\d+(?:,\d+)*)$/;

function unitCode(unit: string): "k" | "m" {
  return unit.toLowerCase().startsWith("m") ? "m" : "k";
}

function unitLabel(code: string): "km" | "miles" {
  return code === "m" ? "miles" : "km";
}

export const locatleGame: GameDefinition = {
  slug: "locatle",
  name: "Locatle",
  url: "https://locatle.strct.net/",
  accentColor: "#0ea5e9",
  icon: "📍",
  description:
    "Guess which country a daily mystery photograph was taken in using distance clues: created by strct.",
  direction: "lower_better",
  maxScore: 6,
  epochDate: LOCATLE_EPOCH,
  notationVersion: 1,
  encodeNotation(parsed: NotationEncodeInput): string {
    const unitRaw = typeof parsed.metadata?.unit === "string" ? parsed.metadata.unit : "km";
    const u = unitCode(unitRaw);
    const distances = Array.isArray(parsed.metadata?.distances)
      ? parsed.metadata.distances
          .map((d) => Math.max(0, Math.round(Number(d))))
          .filter((d) => Number.isFinite(d))
      : [];
    if (distances.length === 0) return "";
    const tag = parsed.won ? String(Math.max(1, Math.min(6, Math.round(parsed.score)))) : "X";
    return `lc${tag}${u}:${distances.join(",")}`;
  },
  decodeNotation(notation: string, version = 1): DecodedScore | null {
    if (version !== 1) return null;
    const m = notation.match(NOTATION_RE);
    if (!m) return null;
    const won = m[1] !== "X";
    const u = unitLabel(m[2]!);
    const distances = m[3]!.split(",").map((d) => Number.parseInt(d, 10));
    const guesses = won ? Number.parseInt(m[1]!, 10) : distances.length;
    const grid = distances.map((d, idx) =>
      idx === distances.length - 1 ? `${d} ${u} ${won ? "🎉" : "❌"}` : `${d} ${u}`,
    );
    return {
      summaryLabel: won ? `${guesses}/6` : "X/6",
      grid,
      metadata: { guesses, unit: u, distances },
    };
  },
  parse(rawText: string): ParsedScore | null {
    const text = normalizeShareText(rawText);
    const winMatch = text.match(WIN_HEADER_RE);
    const lossMatch = winMatch ? null : text.match(LOSS_HEADER_RE);
    if (!winMatch && !lossMatch) return null;

    const won = Boolean(winMatch);
    const puzzleNumber = parseFormattedInt((winMatch ?? lossMatch)![1]!);
    if (!Number.isFinite(puzzleNumber) || puzzleNumber < 0) return null;

    const lines = text.split("\n").map((l) => l.trim()).filter(Boolean);
    const distances: number[] = [];
    let unit = "km";
    for (const line of lines) {
      const dm = line.match(DIST_LINE_RE);
      if (!dm) continue;
      distances.push(parseFormattedInt(dm[1]!));
      unit = dm[2]!.toLowerCase() === "miles" ? "miles" : "km";
    }
    if (distances.length === 0) return null;

    const guesses = winMatch ? Number.parseInt(winMatch[2]!, 10) : distances.length;
    if (!Number.isFinite(guesses) || guesses < 1) return null;
    const score = won ? guesses : 7;
    const grid = distances.map((d, idx) =>
      idx === distances.length - 1 ? `${d} ${unit} ${won ? "🎉" : "❌"}` : `${d} ${unit}`,
    );

    const base: NotationEncodeInput = {
      gameSlug: "locatle",
      puzzleNumber,
      puzzleDate: getPuzzleDateFromEpoch(LOCATLE_EPOCH, puzzleNumber),
      score,
      maxScore: 6,
      won,
      summaryLabel: won ? `${guesses}/6` : "X/6",
      grid,
      metadata: { guesses, unit, distances },
    };
    const notation = this.encodeNotation(base);
    if (!NOTATION_RE.test(notation)) return null;
    return { ...base, notation, notationVersion: 1 };
  },
};
