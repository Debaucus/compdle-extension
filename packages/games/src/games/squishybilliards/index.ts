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

// #1 launched on 2026-07-06, so puzzle #0 epoch is 2026-07-05 (resets at 04:00 UTC)
const SQUISHY_EPOCH = "2026-07-05";

const SQUISHY_HEADER_RE = /^🎱\s*Squishy\s+Billiards\s+#((?:\d{1,3}(?:[,.'’ ]\d{3})+|\d+))(\s*☀️?)?$/im;
const SQUISHY_SHOTS_RE = /^Cleared\s+in\s+(\d{1,3})\s+shots?\b/im;
const SQUISHY_NOTATION_RE = /^sq(\d{1,3})(f)?$/;

export const squishybilliardsGame: GameDefinition = {
  slug: "squishybilliards",
  name: "Squishy Billiards",
  url: "https://squishybilliards.com/",
  accentColor: "#14b8a6",
  icon: "🎱",
  description:
    "Clear a daily squishy physics pool table in as few shots as possible.",
  direction: "lower_better",
  maxScore: 50,
  epochDate: SQUISHY_EPOCH,
  resetUtcHour: 4,
  notationVersion: 1,
  encodeNotation(parsed: NotationEncodeInput): string {
    const shots = Math.round(parsed.score);
    if (!Number.isFinite(shots) || shots < 1 || shots > 500) return "";
    const firstAttempt = parsed.metadata?.firstAttempt === true ? "f" : "";
    return `sq${shots}${firstAttempt}`;
  },
  decodeNotation(notation: string, version = 1): DecodedScore | null {
    if (version !== 1) return null;
    const match = notation.match(SQUISHY_NOTATION_RE);
    if (!match) return null;
    const shots = Number.parseInt(match[1]!, 10);
    if (!Number.isFinite(shots) || shots < 1 || shots > 500) return null;
    const firstAttempt = Boolean(match[2]);
    return {
      summaryLabel: shots === 1 ? "1 shot" : `${shots} shots`,
      grid: [
        firstAttempt
          ? `Cleared in ${shots} ${shots === 1 ? "shot" : "shots"} ☀️`
          : `Cleared in ${shots} ${shots === 1 ? "shot" : "shots"}`,
      ],
      metadata: { shots, firstAttempt },
    };
  },
  parse(rawText: string): ParsedScore | null {
    const text = normalizeShareText(rawText);
    const headerMatch = text.match(SQUISHY_HEADER_RE);
    if (!headerMatch) return null;
    const puzzleNumber = parseFormattedInt(headerMatch[1]!);
    if (!Number.isFinite(puzzleNumber) || puzzleNumber <= 0) return null;

    const shotsMatch = text.match(SQUISHY_SHOTS_RE);
    if (!shotsMatch) return null;
    const shots = Number.parseInt(shotsMatch[1]!, 10);
    if (!Number.isFinite(shots) || shots < 1 || shots > 500) return null;

    const firstAttempt = Boolean(headerMatch[2]?.trim());
    const grid = [
      firstAttempt
        ? `Cleared in ${shots} ${shots === 1 ? "shot" : "shots"} ☀️`
        : `Cleared in ${shots} ${shots === 1 ? "shot" : "shots"}`,
    ];

    const puzzleDate = getPuzzleDateFromEpoch(SQUISHY_EPOCH, puzzleNumber);
    const base: NotationEncodeInput = {
      gameSlug: "squishybilliards",
      puzzleNumber,
      puzzleDate,
      score: shots,
      maxScore: 50,
      won: true,
      summaryLabel: shots === 1 ? "1 shot" : `${shots} shots`,
      grid,
      metadata: { shots, firstAttempt },
    };
    const notation = this.encodeNotation(base);
    if (!SQUISHY_NOTATION_RE.test(notation)) return null;

    return {
      ...base,
      notation,
      notationVersion: 1,
    };
  },
};
