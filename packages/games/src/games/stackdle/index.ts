import {
  normalizeShareText,
  parseFormattedInt,
} from "../../normalize.js";
import type {
  DecodedScore,
  GameDefinition,
  NotationEncodeInput,
  ParsedScore,
} from "../../types.js";

const STACKDLE_REJECT_RE = /^Stack\s+five\s*[·•\-]\s*practice\b/im;
const STACKDLE_HEADER_RE =
  /^Stack\s+five\s+#((?:\d{1,3}(?:[,.'’ ]\d{3})+|\d+))\s*[·•]\s*(\d{4}-\d{2}-\d{2})(?:\s*[—–\-]\s*(.+))?$/im;
const STACKDLE_HEIGHT_RE =
  /^(\d{1,3}(?:\.\d{1,2})?)\s*cm\s*[·•]\s*(\d{1,2})\/(\d{1,2})\s+standing\b/im;
const STACKDLE_WIN_GOAL_RE =
  /✓\s*(\d{1,3}(?:\.\d{1,2})?)\s*cm\s+goal\s+cleared/i;
const STACKDLE_WIN_FALLBACK_RE = /✓\s*goal\s+cleared/i;
const STACKDLE_STRETCH_RE =
  /★(?:\s*\d{1,3}(?:\.\d{1,2})?\s*cm)?\s*stretch\s+cleared/i;
const STACKDLE_LOSS_GOAL_RE = /Goal:\s*(\d{1,3}(?:\.\d{1,2})?)\s*cm/i;
const STACKDLE_NOTATION_RE =
  /^k(\d{1,3}(?:\.\d{1,2})?)([wx]):(\d{1,2})\/(\d{1,2})(?:;g(\d{1,3}(?:\.\d{1,2})?))?(;s)?$/;

const STACKDLE_EPOCH = "2026-08-31";

function buildStackdleGrid(
  heightCm: number,
  standing: number,
  totalPieces: number,
  won: boolean,
  goalCm: number | undefined,
  stretchCleared: boolean,
): string[] {
  const line1 = `${heightCm.toFixed(1)} cm · ${standing}/${totalPieces} standing`;
  let line2: string;
  if (won) {
    const goalPart =
      goalCm !== undefined
        ? `✓ ${goalCm.toFixed(1)} cm goal cleared`
        : "✓ goal cleared";
    line2 = stretchCleared ? `${goalPart} · ★ stretch cleared` : goalPart;
  } else {
    line2 =
      goalCm !== undefined
        ? `Goal: ${goalCm.toFixed(1)} cm`
        : "Goal not cleared";
  }
  return [line1, line2];
}

function formatStackdleSummary(heightCm: number, won: boolean): string {
  return won ? `${heightCm.toFixed(1)} cm` : `X (${heightCm.toFixed(1)} cm)`;
}

export const stackdleGame: GameDefinition = {
  slug: "stackdle",
  name: "Stackdle",
  url: "https://stackdle.dev/",
  accentColor: "#f59e0b",
  icon: "🧱",
  description:
    "Stack 5 daily physics pieces as tall as possible and clear the target height goal.",
  direction: "higher_better",
  maxScore: 200,
  epochDate: STACKDLE_EPOCH,
  notationVersion: 1,
  encodeNotation(parsed: NotationEncodeInput): string {
    const metaHeight =
      typeof parsed.metadata?.heightCm === "number"
        ? parsed.metadata.heightCm
        : parsed.score;
    const heightCm = Math.max(0, Math.min(500, Number(metaHeight.toFixed(1))));
    const standing =
      typeof parsed.metadata?.standing === "number"
        ? Math.max(0, Math.round(parsed.metadata.standing))
        : 0;
    const totalPieces =
      typeof parsed.metadata?.totalPieces === "number"
        ? Math.max(1, Math.min(20, Math.round(parsed.metadata.totalPieces)))
        : 5;
    if (standing > totalPieces) return "";

    const flag = parsed.won ? "w" : "x";
    const goalCm = parsed.metadata?.goalCm;
    const goalPart =
      typeof goalCm === "number" && Number.isFinite(goalCm) && goalCm > 0
        ? `;g${Number(goalCm.toFixed(1)).toFixed(1)}`
        : "";
    const stretchPart = parsed.metadata?.stretchCleared === true ? ";s" : "";
    return `k${heightCm.toFixed(1)}${flag}:${standing}/${totalPieces}${goalPart}${stretchPart}`;
  },
  decodeNotation(notation: string, version = 1): DecodedScore | null {
    if (version !== 1) return null;
    const match = notation.match(STACKDLE_NOTATION_RE);
    if (!match) return null;

    const heightCm = Number(Number.parseFloat(match[1]!).toFixed(1));
    const won = match[2] === "w";
    const standing = Number.parseInt(match[3]!, 10);
    const totalPieces = Number.parseInt(match[4]!, 10);
    if (
      !Number.isFinite(heightCm) ||
      heightCm < 0 ||
      heightCm > 500 ||
      totalPieces < 1 ||
      totalPieces > 20 ||
      standing < 0 ||
      standing > totalPieces
    ) {
      return null;
    }

    const goalCm = match[5]
      ? Number(Number.parseFloat(match[5]).toFixed(1))
      : undefined;
    const stretchCleared = Boolean(match[6]);

    const metadata: Record<string, string | number | boolean> = {
      heightCm,
      standing,
      totalPieces,
      ...(goalCm !== undefined ? { goalCm } : {}),
      ...(stretchCleared ? { stretchCleared: true } : {}),
    };

    return {
      summaryLabel: formatStackdleSummary(heightCm, won),
      grid: buildStackdleGrid(
        heightCm,
        standing,
        totalPieces,
        won,
        goalCm,
        stretchCleared,
      ),
      metadata,
    };
  },
  parse(rawText: string): ParsedScore | null {
    const text = normalizeShareText(rawText);
    if (STACKDLE_REJECT_RE.test(text)) return null;

    const headerMatch = text.match(STACKDLE_HEADER_RE);
    if (!headerMatch) return null;

    const puzzleNumber = parseFormattedInt(headerMatch[1]!);
    if (puzzleNumber <= 0) return null;
    const puzzleDate = headerMatch[2]!;
    const rawTitle = headerMatch[3]?.trim();
    const puzzleTitle = rawTitle ? rawTitle : undefined;

    const heightMatch = text.match(STACKDLE_HEIGHT_RE);
    if (!heightMatch) return null;

    const heightCm = Number(Number.parseFloat(heightMatch[1]!).toFixed(1));
    const standing = Number.parseInt(heightMatch[2]!, 10);
    const totalPieces = Number.parseInt(heightMatch[3]!, 10);
    if (
      !Number.isFinite(heightCm) ||
      heightCm < 0 ||
      heightCm > 500 ||
      totalPieces < 1 ||
      totalPieces > 20 ||
      standing < 0 ||
      standing > totalPieces
    ) {
      return null;
    }

    let won = false;
    let goalCm: number | undefined;
    const winGoalMatch = text.match(STACKDLE_WIN_GOAL_RE);
    if (winGoalMatch) {
      won = true;
      goalCm = Number(Number.parseFloat(winGoalMatch[1]!).toFixed(1));
    } else if (STACKDLE_WIN_FALLBACK_RE.test(text)) {
      won = true;
    } else {
      const lossGoalMatch = text.match(STACKDLE_LOSS_GOAL_RE);
      if (lossGoalMatch) {
        won = false;
        goalCm = Number(Number.parseFloat(lossGoalMatch[1]!).toFixed(1));
      }
    }

    const stretchCleared = STACKDLE_STRETCH_RE.test(text);
    const grid = buildStackdleGrid(
      heightCm,
      standing,
      totalPieces,
      won,
      goalCm,
      stretchCleared,
    );

    const metadata: Record<string, string | number | boolean> = {
      heightCm,
      standing,
      totalPieces,
      ...(goalCm !== undefined ? { goalCm } : {}),
      ...(stretchCleared ? { stretchCleared: true } : {}),
    };

    const base: NotationEncodeInput = {
      gameSlug: "stackdle",
      puzzleNumber,
      puzzleDate,
      ...(puzzleTitle ? { puzzleTitle } : {}),
      score: heightCm,
      maxScore: 200,
      won,
      summaryLabel: formatStackdleSummary(heightCm, won),
      grid,
      metadata,
    };

    const notation = this.encodeNotation(base);
    if (!STACKDLE_NOTATION_RE.test(notation)) return null;

    return {
      ...base,
      notation,
      notationVersion: 1,
    };
  },
};
