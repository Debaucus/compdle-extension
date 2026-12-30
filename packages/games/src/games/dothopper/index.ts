import { normalizeShareText, parseDateFromText, parseFormattedInt } from "../../normalize.js";
import type {
  DecodedScore,
  GameDefinition,
  NotationEncodeInput,
  ParsedScore,
} from "../../types.js";

const HEADER_RE = /^Dot\s+Hopper\s+[—–-]\s+(.+?)\s*$/im;
const RANK_RE = /^I\s+got\s+(.+?)\.\s+Can\s+you/im;
const PEG_ROW_RE = /^((?:🔵|🟣|🟢|🔴)+)\s*$/u;
const PRO_RE = /^Pro\s+mode\s+[—–-]\s+no\s+Undo\s*$/im;
const TRIES_RE = /^Tries:\s*(\d+)\s*$/im;
const PLAY_NUM_RE = /#\/play\/(\d+)/i;
const NOTATION_RE = /^dhp(\d{1,2})(p?)(?:t(\d{1,3}))?:([BPGR]+(?:\/[BPGR]+)*)$/;

const EMOJI_TO_ASCII: Record<string, string> = { "🔵": "B", "🟣": "P", "🟢": "G", "🔴": "R" };
const ASCII_TO_EMOJI: Record<string, string> = { B: "🔵", P: "🟣", G: "🟢", R: "🔴" };

const SHORT_MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"] as const;

export function formatDotHopperDate(isoDate: string): string {
  const [y, m, d] = isoDate.split("-").map(Number);
  if (!y || !m || !d) return isoDate;
  return `${SHORT_MONTHS[m - 1] ?? "Jan"} ${d}, ${y}`;
}

export const dothopperGame: GameDefinition = {
  slug: "dothopper",
  name: "Dot Hopper",
  url: "https://dothopper.com/",
  accentColor: "#2a5eea",
  icon: "🔵",
  description:
    "Hop colored dots over each other on a daily peg-solitaire board until as few dots remain as possible.",
  direction: "lower_better",
  maxScore: 20,
  epochDate: "2026-01-01",
  notationVersion: 1,
  encodeNotation(parsed: NotationEncodeInput): string {
    const rows = (parsed.grid ?? []).map((line) =>
      [...line].map((c) => EMOJI_TO_ASCII[c] ?? "").join(""),
    );
    if (rows.length === 0 || rows.some((r) => !r)) return "";
    const pegs = Math.max(1, Math.min(99, Math.round(parsed.score)));
    const pro = parsed.metadata?.proMode === true ? "p" : "";
    const tries = typeof parsed.metadata?.tries === "number" && parsed.metadata.tries > 0
      ? `t${Math.min(999, Math.round(parsed.metadata.tries))}`
      : "";
    return `dhp${pegs}${pro}${tries}:${rows.join("/")}`;
  },
  decodeNotation(notation: string, version = 1): DecodedScore | null {
    if (version !== 1) return null;
    const m = notation.match(NOTATION_RE);
    if (!m) return null;
    const pegs = Number.parseInt(m[1]!, 10);
    const proMode = m[2] === "p";
    const tries = m[3] ? Number.parseInt(m[3], 10) : null;
    const rows = m[4]!.split("/").map((r) => [...r].map((c) => ASCII_TO_EMOJI[c] ?? "").join(""));
    const label = `${pegs} ${pegs === 1 ? "peg left" : "pegs left"}`;
    return {
      summaryLabel: label,
      grid: rows,
      metadata: { pegs, proMode, tries },
    };
  },
  parse(rawText: string): ParsedScore | null {
    const text = normalizeShareText(rawText);
    const hm = text.match(HEADER_RE);
    if (!hm) return null;
    const puzzleDate = parseDateFromText(hm[1]!);
    if (!puzzleDate) return null;

    const rows = text
      .split("\n")
      .map((l) => l.trim())
      .filter((l) => PEG_ROW_RE.test(l));
    if (rows.length === 0) return null;

    const pegs = rows.reduce((sum, r) => sum + [...r].length, 0);
    if (pegs < 1 || pegs > 99) return null;

    const proMode = PRO_RE.test(text);
    const trm = text.match(TRIES_RE);
    const tries = trm ? Number.parseInt(trm[1]!, 10) : null;
    const pnm = text.match(PLAY_NUM_RE);
    const puzzleNumber = pnm
      ? parseFormattedInt(pnm[1]!)
      : Number.parseInt(puzzleDate.replace(/-/g, ""), 10);
    const rkm = text.match(RANK_RE);
    const rank = rkm ? rkm[1]!.trim() : "";

    const base: NotationEncodeInput = {
      gameSlug: "dothopper",
      puzzleNumber,
      puzzleDate,
      score: pegs,
      maxScore: 20,
      won: pegs === 1,
      summaryLabel: `${pegs} ${pegs === 1 ? "peg left" : "pegs left"}`,
      grid: rows,
      metadata: { pegs, proMode, tries, rank: rank || undefined },
    };
    const notation = this.encodeNotation(base);
    if (!NOTATION_RE.test(notation)) return null;
    return { ...base, puzzleTitle: rank || undefined, notation, notationVersion: 1 };
  },
};
