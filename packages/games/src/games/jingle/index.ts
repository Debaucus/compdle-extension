import {
  getPuzzleDateFromEpoch,
  normalizeShareText,
  parseDurationSeconds,
  parseFormattedInt,
} from "../../normalize.js";
import type {
  DecodedScore,
  GameDefinition,
  NotationEncodeInput,
  ParsedScore,
} from "../../types.js";

// Verified in https://jingle.rs/assets/index-BI7vi3CU.js (Ew: new Date("2024-05-17"), #1 = 2024-05-18)
const JINGLE_EPOCH = "2024-05-17";

const HEADER_RE =
  /^I\s+scored\s+((?:\d{1,3}(?:[,.'’ ]\d{3})+|\d+))\s+on\s+Jingle\s+challenge\s+#((?:\d{1,3}(?:[,.'’ ]\d{3})+|\d+))!\s+I\s+finished\s+in\s+(\d+:\d{2}(?::\d{2})?|\d+(?:\.\d+)?s)\s+and\s+(?:placed\s+in\s+the\s+top\s+(\d+(?:\.\d+)?)%|achieved\s+first\s+place!)/im;
const SONG_ROW_RE = /^(\d{1,4})\s+(?:🟢|🟡|🔴)\s*$/u;
const NOTATION_RE =
  /^jng(\d{1,4})t(\d+)(f|p\d+):(\d{1,4}(?:-\d{1,4}){0,9})$/;

function formatTime(secs: number): string {
  const s = Math.max(0, Math.round(secs));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

function formatSongRow(val: number): string {
  if (val === 0) return "0 🔴";
  if (val === 1000) return "1000 🟢";
  return `${val} 🟡`;
}

export const jingleGame: GameDefinition = {
  slug: "jingle",
  name: "Jingle.rs",
  url: "https://jingle.rs/",
  accentColor: "#d97706",
  icon: "🎵",
  description:
    "Locate five daily Old School RuneScape music tracks on the Gielinor world map to score up to 5,000 points.",
  direction: "higher_better",
  maxScore: 5000,
  epochDate: JINGLE_EPOCH,
  notationVersion: 1,
  encodeNotation(parsed: NotationEncodeInput): string {
    const score = Math.max(0, Math.min(5000, Math.round(parsed.score)));
    const secs = Math.max(0, Math.round(Number(parsed.metadata?.seconds ?? 0)));
    const pctTenths = parsed.metadata?.pctTenths;
    const rankPart =
      parsed.metadata?.firstPlace === true
        ? "f"
        : `p${Math.max(0, Math.round(Number(pctTenths ?? 0)))}`;
    const scores = (parsed.grid ?? [])
      .map((line) => line.match(/^(\d+)/)?.[1])
      .filter((v): v is string => Boolean(v));
    if (scores.length === 0) return "";
    return `jng${score}t${secs}${rankPart}:${scores.join("-")}`;
  },
  decodeNotation(notation: string, version = 1): DecodedScore | null {
    if (version !== 1) return null;
    const m = notation.match(NOTATION_RE);
    if (!m) return null;
    const score = Number.parseInt(m[1]!, 10);
    const seconds = Number.parseInt(m[2]!, 10);
    const rankTok = m[3]!;
    const firstPlace = rankTok === "f";
    const pctTenths = firstPlace ? 0 : Number.parseInt(rankTok.slice(1), 10);
    const values = m[4]!.split("-").map((v) => Number.parseInt(v, 10));
    return {
      summaryLabel: `${score.toLocaleString("en-US")}/5,000`,
      grid: values.map(formatSongRow),
      metadata: {
        won: score > 0,
        seconds,
        firstPlace,
        pctTenths,
      },
    };
  },
  parse(rawText: string): ParsedScore | null {
    const text = normalizeShareText(rawText);
    const hm = text.match(HEADER_RE);
    if (!hm) return null;

    const score = parseFormattedInt(hm[1]!);
    const puzzleNumber = parseFormattedInt(hm[2]!);
    if (!Number.isFinite(score) || score < 0 || score > 5000) return null;
    if (!Number.isFinite(puzzleNumber) || puzzleNumber < 1) return null;

    const rawTime = hm[3]!;
    const seconds = rawTime.endsWith("s")
      ? Math.round(Number.parseFloat(rawTime))
      : parseDurationSeconds(rawTime);
    if (seconds === null) return null;

    const firstPlace = hm[4] === undefined;
    const pctTenths = firstPlace
      ? 0
      : Math.round(Number.parseFloat(hm[4]!) * 10);

    const values: number[] = [];
    for (const line of text.split("\n").map((l) => l.trim())) {
      const rm = line.match(SONG_ROW_RE);
      if (rm) values.push(Number.parseInt(rm[1]!, 10));
    }
    if (values.length === 0) return null;

    const base: NotationEncodeInput = {
      gameSlug: "jingle",
      puzzleNumber,
      puzzleDate: getPuzzleDateFromEpoch(JINGLE_EPOCH, puzzleNumber),
      score,
      maxScore: 5000,
      won: score > 0,
      summaryLabel: `${score.toLocaleString("en-US")}/5,000`,
      grid: values.map(formatSongRow),
      metadata: {
        won: score > 0,
        seconds,
        firstPlace,
        pctTenths,
      },
    };
    const notation = this.encodeNotation(base);
    if (!NOTATION_RE.test(notation)) return null;
    return { ...base, notation, notationVersion: 1 };
  },
};

export { formatTime };
