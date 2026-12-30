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

// startDate = 2026-10-13 (#1) -> epoch (#0) is 2026-10-12
const EPOCH = "2026-10-12";
const NUM = "(?:\\d{1,3}(?:[,.'’ ]\\d{3})+|\\d+)";
const HEADER_RE = new RegExp(`^#?Gegenpressure\\s+#?(${NUM})\\b`, "iu");
const POINTS_RE = /^((?:[0-9]\uFE0F?\u20E3)+)\s+points?$/im;
const TARGET_RE = /^(✅\s*Target\s+beaten|❌\s*Target\s+missed)$/imu;
const LINES_RE = /^💥\s*(\d+)\s+lines?\s+cleared$/imu;
const GUNGHO_RE = /^🔥\s*(\d+|—|-)\s+Gung\s+Ho\s+points?$/imu;
const NOTATION_RE = /^gp(\d+)([wx]?)l(\d+)h(\d+|n)$/;

function intToKeycaps(score: number): string {
  return [...String(Math.max(0, Math.round(score)))]
    .map((d) => `${d}\uFE0F\u20E3`)
    .join("");
}

export const gegenpressureGame: GameDefinition = {
  slug: "gegenpressure",
  name: "Gegenpressure",
  url: "https://playfootball.games/gegenpressure/",
  accentColor: "#f97316",
  icon: "🔥",
  description:
    "Beat the daily football target with fast-paced category matches and Gung Ho streaks.",
  direction: "higher_better",
  maxScore: 100,
  epochDate: EPOCH,
  notationVersion: 1,
  encodeNotation(parsed: NotationEncodeInput): string {
    const score = Math.max(0, Math.round(parsed.score));
    const flag = parsed.metadata?.targetBeaten === true
      ? "w"
      : parsed.metadata?.targetBeaten === false
        ? "x"
        : "";
    const lines = Math.max(0, Math.round(Number(parsed.metadata?.linesCleared ?? 0)));
    const gh = typeof parsed.metadata?.gungHoPoints === "number"
      ? String(Math.max(0, Math.round(parsed.metadata.gungHoPoints)))
      : "n";
    return `gp${score}${flag}l${lines}h${gh}`;
  },
  decodeNotation(notation: string, version = 1): DecodedScore | null {
    if (version !== 1) return null;
    const m = notation.match(NOTATION_RE);
    if (!m) return null;
    const score = Number.parseInt(m[1]!, 10);
    const targetBeaten = m[2] === "w" ? true : m[2] === "x" ? false : undefined;
    const linesCleared = Number.parseInt(m[3]!, 10);
    const gungHoPoints = m[4] === "n" ? undefined : Number.parseInt(m[4]!, 10);
    const grid = [
      `${intToKeycaps(score)} points`,
      ...(targetBeaten === true
        ? ["✅ Target beaten"]
        : targetBeaten === false
          ? ["❌ Target missed"]
          : []),
      `💥 ${linesCleared} lines cleared`,
      `🔥 ${gungHoPoints ?? "—"} Gung Ho points`,
    ];
    return {
      summaryLabel: `${score} pts`,
      grid,
      metadata: {
        score,
        linesCleared,
        ...(gungHoPoints !== undefined ? { gungHoPoints } : {}),
        ...(targetBeaten !== undefined ? { targetBeaten } : {}),
      },
    };
  },
  parse(rawText: string): ParsedScore | null {
    const text = normalizeShareText(rawText);
    const lines = text.split("\n").map((l) => l.trim()).filter(Boolean);
    if (lines.length < 2) return null;

    const hm = lines[0]!.match(HEADER_RE);
    if (!hm) return null;
    const puzzleNumber = parseFormattedInt(hm[1]!);
    if (!Number.isFinite(puzzleNumber) || puzzleNumber < 1) return null;

    const pm = text.match(POINTS_RE);
    if (!pm) return null;
    const score = Number.parseInt(pm[1]!.replace(/\uFE0F?\u20E3/g, ""), 10);
    if (!Number.isFinite(score) || score < 0) return null;

    const tm = text.match(TARGET_RE);
    const targetBeaten = tm ? tm[1]!.startsWith("✅") : undefined;
    const lm = text.match(LINES_RE);
    const linesCleared = lm ? Number.parseInt(lm[1]!, 10) : 0;
    const ghm = text.match(GUNGHO_RE);
    const gungHoPoints =
      ghm && /^\d+$/.test(ghm[1]!) ? Number.parseInt(ghm[1]!, 10) : undefined;

    const grid = [
      `${intToKeycaps(score)} points`,
      ...(targetBeaten === true
        ? ["✅ Target beaten"]
        : targetBeaten === false
          ? ["❌ Target missed"]
          : []),
      `💥 ${linesCleared} lines cleared`,
      `🔥 ${gungHoPoints ?? "—"} Gung Ho points`,
    ];

    const base: NotationEncodeInput = {
      gameSlug: "gegenpressure",
      puzzleNumber,
      puzzleDate: getPuzzleDateFromEpoch(EPOCH, puzzleNumber),
      score,
      maxScore: Math.max(100, score),
      won: targetBeaten ?? true,
      summaryLabel: `${score} pts`,
      grid,
      metadata: {
        score,
        linesCleared,
        ...(gungHoPoints !== undefined ? { gungHoPoints } : {}),
        ...(targetBeaten !== undefined ? { targetBeaten } : {}),
      },
    };
    const notation = this.encodeNotation(base);
    if (!NOTATION_RE.test(notation)) return null;
    return { ...base, notation, notationVersion: 1 };
  },
};
