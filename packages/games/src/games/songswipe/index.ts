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

// play.songswipe.fun bundle: IL = Lo("2023-11-20"), o = round((t - IL)/864e5) + 1 (#1 = 2023-11-20)
const EPOCH = "2023-11-19";

const HEADER_RE = /^#Songswipe\s+#((?:\d{1,3}(?:[,.'’ ]\d{3})+|\d+))(\s*🙈)?\s*$/imu;
const ROW_RE = /^(?:(?:🟩|🟥|⬛)\uFE0F?){5}$/u;
const SCORE_RE = /^((?:❤\uFE0F?|💔)+)\s*-\s*(\d{1,2})\/10\s*$/mu;
const NOTATION_RE = /^ssw(\d{1,2})\/10:([0-3])(b?):([GRB]{5}\/[GRB]{5})$/;

const EMOJI_TO_ASCII: Record<string, string> = {
  "🟩": "G",
  "🟥": "R",
  "⬛": "B",
};
const ASCII_TO_EMOJI: Record<string, string> = {
  G: "🟩",
  R: "🟥",
  B: "⬛",
};

function rowToAscii(row: string): string {
  return [...row.replace(/\uFE0F/g, "")]
    .map((ch) => EMOJI_TO_ASCII[ch] ?? "")
    .join("");
}

export const songswipeGame: GameDefinition = {
  slug: "songswipe",
  name: "SongSwipe",
  url: "https://play.songswipe.fun/",
  accentColor: "#ec4899",
  icon: "🎵",
  description:
    "Swipe through 10 daily music snippets and guess higher or lower before losing three lives.",
  direction: "higher_better",
  maxScore: 10,
  epochDate: EPOCH,
  notationVersion: 1,
  encodeNotation(parsed: NotationEncodeInput): string {
    const score = Math.round(parsed.score);
    if (!Number.isFinite(score) || score < 0 || score > 10) return "";
    const lives = Math.min(3, Math.max(0, Number(parsed.metadata?.lives ?? 0)));
    const blurry = parsed.metadata?.blurryCover === true ? "b" : "";
    const rows = parsed.grid.map(rowToAscii).filter((r) => r.length === 5);
    if (rows.length !== 2) return "";
    return `ssw${score}/10:${lives}${blurry}:${rows.join("/")}`;
  },
  decodeNotation(notation: string, version = 1): DecodedScore | null {
    if (version !== 1) return null;
    const m = notation.match(NOTATION_RE);
    if (!m) return null;
    const score = Number.parseInt(m[1]!, 10);
    const lives = Number.parseInt(m[2]!, 10);
    const blurryCover = m[3] === "b";
    const rows = m[4]!
      .split("/")
      .map((r) => [...r].map((ch) => ASCII_TO_EMOJI[ch] ?? "").join(""));
    return {
      summaryLabel: `${score}/10`,
      grid: rows,
      metadata: {
        score,
        lives,
        blurryCover,
        won: score > 0,
      },
    };
  },
  parse(rawText: string): ParsedScore | null {
    const text = normalizeShareText(rawText);
    const hm = text.match(HEADER_RE);
    const sm = text.match(SCORE_RE);
    if (!hm || !sm) return null;

    const puzzleNumber = parseFormattedInt(hm[1]!);
    const score = Number.parseInt(sm[2]!, 10);
    if (!Number.isFinite(puzzleNumber) || puzzleNumber <= 0) return null;
    if (!Number.isFinite(score) || score < 0 || score > 10) return null;

    const blurryCover = Boolean(hm[2]);
    const heartsStr = sm[1]!.replace(/\uFE0F/g, "");
    const lives = [...heartsStr].filter((ch) => ch === "❤").length;
    if (lives < 0 || lives > 3) return null;

    const gridRows = text
      .split("\n")
      .map((l) => l.trim())
      .filter((l) => ROW_RE.test(l));
    if (gridRows.length !== 2) return null;
    const canonicalGrid = gridRows.map((l) =>
      [...rowToAscii(l)].map((ch) => ASCII_TO_EMOJI[ch] ?? "").join(""),
    );

    const won = score > 0;
    const base: NotationEncodeInput = {
      gameSlug: "songswipe",
      puzzleNumber,
      puzzleDate: getPuzzleDateFromEpoch(EPOCH, puzzleNumber),
      score,
      maxScore: 10,
      won,
      summaryLabel: `${score}/10`,
      grid: canonicalGrid,
      metadata: { score, lives, blurryCover, won },
    };
    const notation = this.encodeNotation(base);
    if (!NOTATION_RE.test(notation)) return null;
    return { ...base, notation, notationVersion: 1 };
  },
};
