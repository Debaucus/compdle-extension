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

// Remix startDate = 2023-04-15 (#1) -> epoch (#0) is 2023-04-14
const EPOCH = "2023-04-14";
const NUM = "(?:\\d{1,3}(?:[,.'’ ]\\d{3})+|\\d+)";
const HEADER_RE = new RegExp(
  `^#?SuperDraftSoccer\\s+([\\p{L}\\p{M}]+(?:\\s+[\\p{L}\\p{M}]+)*)\\s+(${NUM})\\s+(${NUM})(?:\\s*\\/\\s*(${NUM}))?\\b`,
  "iu",
);
const NOTATION_RE = /^sds(\d+)(?:\/(\d+))?(?::([a-z]+))?$/;

export const superdraftsoccerGame: GameDefinition = {
  slug: "superdraftsoccer",
  name: "SuperDraft Soccer",
  url: "https://playfootball.games/superdraft-soccer/remix/",
  accentColor: "#6366f1",
  icon: "💰",
  description:
    "Build the ultimate daily football XI from a random selection of clubs and nations.",
  direction: "higher_better",
  maxScore: 100,
  epochDate: EPOCH,
  notationVersion: 1,
  encodeNotation(parsed: NotationEncodeInput): string {
    const score = Math.max(0, Math.round(parsed.score));
    const max =
      typeof parsed.metadata?.denominator === "number"
        ? `/${Math.max(1, Math.round(parsed.metadata.denominator))}`
        : "";
    const mode =
      typeof parsed.metadata?.mode === "string"
        ? `:${parsed.metadata.mode.toLowerCase().replace(/[^a-z]/g, "")}`
        : "";
    return `sds${score}${max}${mode}`;
  },
  decodeNotation(notation: string, version = 1): DecodedScore | null {
    if (version !== 1) return null;
    const m = notation.match(NOTATION_RE);
    if (!m) return null;
    const score = Number.parseInt(m[1]!, 10);
    const denominator = m[2] !== undefined ? Number.parseInt(m[2], 10) : undefined;
    const mode = m[3] || undefined;
    return {
      summaryLabel: denominator !== undefined ? `${score}/${denominator}` : `${score}`,
      grid: [],
      metadata: {
        score,
        ...(denominator !== undefined ? { denominator } : {}),
        ...(mode ? { mode } : {}),
      },
    };
  },
  parse(rawText: string): ParsedScore | null {
    const text = normalizeShareText(rawText);
    const lines = text.split("\n").map((l) => l.trim()).filter(Boolean);
    if (lines.length === 0) return null;

    const hm = lines[0]!.match(HEADER_RE);
    if (!hm) return null;
    const mode = hm[1]!.trim();
    const puzzleNumber = parseFormattedInt(hm[2]!);
    const score = parseFormattedInt(hm[3]!);
    const denominator = hm[4] !== undefined ? parseFormattedInt(hm[4]) : undefined;
    if (!Number.isFinite(puzzleNumber) || puzzleNumber < 1 || !Number.isFinite(score)) {
      return null;
    }

    const base: NotationEncodeInput = {
      gameSlug: "superdraftsoccer",
      puzzleNumber,
      puzzleDate: getPuzzleDateFromEpoch(EPOCH, puzzleNumber),
      score,
      maxScore: denominator ?? Math.max(100, score),
      won: score > 0,
      summaryLabel: denominator !== undefined ? `${score}/${denominator}` : `${score}`,
      grid: [],
      metadata: {
        score,
        ...(denominator !== undefined ? { denominator } : {}),
        mode: mode.toLowerCase().replace(/[^a-z]/g, ""),
      },
    };
    const notation = this.encodeNotation(base);
    if (!NOTATION_RE.test(notation)) return null;
    return { ...base, notation, notationVersion: 1 };
  },
};
