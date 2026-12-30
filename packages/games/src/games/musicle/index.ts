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

// assets.musicle.app/js/lib_26.11.js: options.firstday = new Date(2022, 1, 10) -> day #1 = 2022-02-11
const EPOCH = "2022-02-10";

const HEADER_RE =
  /^Musicle\s*\/\s*([^\n#]+?)\s+#((?:\d{1,3}(?:[,.'’ ]\d{3})+|\d+))\s+\(([0-3])\/3\)(.*)$/im;
const ROW_RE = /^((?:(?:🟩|🟥)\uFE0F?\s*){3})$/mu;
const NOTATION_RE = /^msc([0-3])\/3:([GR]{3})(h?)$/;

const EMOJI_TO_ASCII: Record<string, string> = { "🟩": "G", "🟥": "R" };
const ASCII_TO_EMOJI: Record<string, string> = { G: "🟩", R: "🟥" };

function toAscii(raw: string): string {
  return [...raw.replace(/[\uFE0F\s]/g, "")]
    .map((ch) => EMOJI_TO_ASCII[ch] ?? "")
    .join("");
}

export const musicleGame: GameDefinition = {
  slug: "musicle",
  name: "Musicle",
  url: "https://musicle.app/",
  accentColor: "#f43f5e",
  icon: "🎧",
  description:
    "Identify three daily song clips in your favorite music genre or decade.",
  direction: "higher_better",
  maxScore: 3,
  epochDate: EPOCH,
  notationVersion: 1,
  encodeNotation(parsed: NotationEncodeInput): string {
    const score = Math.round(parsed.score);
    if (!Number.isFinite(score) || score < 0 || score > 3) return "";
    const ascii = toAscii(parsed.grid[0] ?? "");
    if (ascii.length !== 3) return "";
    const hard = parsed.metadata?.hardMode === true ? "h" : "";
    return `msc${score}/3:${ascii}${hard}`;
  },
  decodeNotation(notation: string, version = 1): DecodedScore | null {
    if (version !== 1) return null;
    const m = notation.match(NOTATION_RE);
    if (!m) return null;
    const score = Number.parseInt(m[1]!, 10);
    const hardMode = m[3] === "h";
    const row = [...m[2]!].map((ch) => ASCII_TO_EMOJI[ch] ?? "").join(" ");
    return {
      summaryLabel: `${score}/3`,
      grid: [row],
      metadata: {
        score,
        won: score > 0,
        ...(hardMode ? { hardMode: true } : {}),
      },
    };
  },
  parse(rawText: string): ParsedScore | null {
    const text = normalizeShareText(rawText);
    const hm = text.match(HEADER_RE);
    if (!hm) return null;

    const flavor = hm[1]!.trim();
    const puzzleNumber = parseFormattedInt(hm[2]!);
    const score = Number.parseInt(hm[3]!, 10);
    const tail = hm[4] ?? "";
    const hardMode = tail.includes("🔥");
    if (!Number.isFinite(puzzleNumber) || puzzleNumber <= 0) return null;
    if (!Number.isFinite(score) || score < 0 || score > 3) return null;

    const rm = text.match(ROW_RE);
    const ascii = rm ? toAscii(rm[1]!) : "";
    if (ascii.length !== 3) return null;
    const won = score > 0;
    const row = [...ascii].map((ch) => ASCII_TO_EMOJI[ch] ?? "").join(" ");

    const base: NotationEncodeInput = {
      gameSlug: "musicle",
      puzzleNumber,
      puzzleDate: getPuzzleDateFromEpoch(EPOCH, puzzleNumber),
      score,
      maxScore: 3,
      won,
      summaryLabel: `${score}/3`,
      grid: [row],
      metadata: {
        score,
        won,
        flavor,
        ...(hardMode ? { hardMode: true } : {}),
      },
    };
    const notation = this.encodeNotation(base);
    if (!NOTATION_RE.test(notation)) return null;
    return { ...base, notation, notationVersion: 1 };
  },
};
