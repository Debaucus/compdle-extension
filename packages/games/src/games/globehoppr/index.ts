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

const GLOBEHOPPR_EPOCH = "2026-04-19";

const HEADER_RE = /^GlobeHoppr\s+Daily\s+#((?:\d{1,3}(?:[,.'’ ]\d{3})+|\d+))\b/im;
const ROW_RE = /^((?:🔴|🟡|🟣|🟢|🔵)+)\s*$/mu;
const STATS_RE = /^Jumps:\s*(\d+)\s*\|\s*Missed\s+Guesses:\s*(\d+)\s*\|\s*Hints:\s*(\d+)/im;
const SCORE_RE = /^Overall\s+Score:\s*(\d+)\s*\|\s*Shortest\s+Route:\s*(\d+)/im;
const URL_DATE_RE = /[?&]d=(\d{4}-\d{2}-\d{2})\b/;
const NOTATION_RE = /^ghp(\d+)\/(\d+):j(\d+)m(\d+)h(\d+):([RYPGB]+)$/;

const EMOJI_TO_ASCII: Record<string, string> = {
  "🔴": "R", "🟡": "Y", "🟣": "P", "🟢": "G", "🔵": "B",
};
const ASCII_TO_EMOJI: Record<string, string> = {
  R: "🔴", Y: "🟡", P: "🟣", G: "🟢", B: "🔵",
};

export const globehopprGame: GameDefinition = {
  slug: "globehoppr",
  name: "GlobeHoppr",
  url: "https://globehoppr.com/",
  accentColor: "#0891b2",
  icon: "✈️",
  description:
    "Hop from start country to target country in the fewest jumps, missed guesses, and hints on GlobeHoppr.",
  direction: "lower_better",
  maxScore: 50,
  epochDate: GLOBEHOPPR_EPOCH,
  notationVersion: 1,
  encodeNotation(parsed: NotationEncodeInput): string {
    const score = Math.round(parsed.score);
    const shortest = Math.round(Number(parsed.metadata?.shortest ?? 1));
    const jumps = Math.round(Number(parsed.metadata?.jumps ?? score));
    const misses = Math.round(Number(parsed.metadata?.misses ?? 0));
    const hints = Math.round(Number(parsed.metadata?.hints ?? 0));
    const ascii = [...(parsed.grid[0] ?? "")].map((ch) => EMOJI_TO_ASCII[ch] ?? "").join("");
    if (!ascii || !Number.isFinite(score) || score < 0) return "";
    return `ghp${score}/${shortest}:j${jumps}m${misses}h${hints}:${ascii}`;
  },
  decodeNotation(notation: string, version = 1): DecodedScore | null {
    if (version !== 1) return null;
    const m = notation.match(NOTATION_RE);
    if (!m) return null;
    const score = Number.parseInt(m[1]!, 10);
    const shortest = Number.parseInt(m[2]!, 10);
    const jumps = Number.parseInt(m[3]!, 10);
    const misses = Number.parseInt(m[4]!, 10);
    const hints = Number.parseInt(m[5]!, 10);
    const emoji = [...m[6]!].map((ch) => ASCII_TO_EMOJI[ch] ?? "").join("");
    return {
      summaryLabel: `${score} (par ${shortest})`,
      grid: [emoji],
      metadata: { score, shortest, jumps, misses, hints },
    };
  },
  parse(rawText: string): ParsedScore | null {
    const text = normalizeShareText(rawText);
    const hm = text.match(HEADER_RE);
    const rm = text.match(ROW_RE);
    const stm = text.match(STATS_RE);
    const scm = text.match(SCORE_RE);
    if (!hm || !rm || !stm || !scm) return null;

    const puzzleNumber = parseFormattedInt(hm[1]!);
    const jumps = Number.parseInt(stm[1]!, 10);
    const misses = Number.parseInt(stm[2]!, 10);
    const hints = Number.parseInt(stm[3]!, 10);
    const score = Number.parseInt(scm[1]!, 10);
    const shortest = Number.parseInt(scm[2]!, 10);
    if (!Number.isFinite(puzzleNumber) || puzzleNumber <= 0 || !Number.isFinite(score)) return null;

    const urlDate = text.match(URL_DATE_RE)?.[1];
    const puzzleDate = urlDate ?? getPuzzleDateFromEpoch(GLOBEHOPPR_EPOCH, puzzleNumber);
    const emojiRow = rm[1]!;

    const base: NotationEncodeInput = {
      gameSlug: "globehoppr",
      puzzleNumber,
      puzzleDate,
      score,
      maxScore: 50,
      won: true,
      summaryLabel: `${score} (par ${shortest})`,
      grid: [emojiRow],
      metadata: { score, shortest, jumps, misses, hints },
    };
    const notation = this.encodeNotation(base);
    if (!NOTATION_RE.test(notation)) return null;
    return { ...base, notation, notationVersion: 1 };
  },
};
