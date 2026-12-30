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

// generatePerms() starts id=1 on 2024-06-01; Takes #r = gameNumber - 596.
// Takes #1 (gameNumber 597) = 2026-01-18, so puzzle #0 epoch is 2026-01-17.
const TAKES_EPOCH = "2026-01-17";

const HEADER_RE = /^Takes\s+#((?:\d{1,3}(?:[,.'’ ]\d{3})+|\d+))\b/im;
const TIER_LINE_RE =
  /^(🟢\s*Easy|🟠\s*Medium|🔴\s*Hard|🟣\s*Expert)\s*:\s*(.+)$/u;

type TierCode = "E" | "M" | "H" | "X";

const TIER_META: Record<TierCode, { label: string }> = {
  E: { label: "🟢 Easy" },
  M: { label: "🟠 Medium" },
  H: { label: "🔴 Hard" },
  X: { label: "🟣 Expert" },
};

const TIER_ORDER: TierCode[] = ["E", "M", "H", "X"];

interface ParsedTier {
  code: TierCode;
  state: "won_time" | "won_check" | "partial" | "progress" | "not_started";
  seconds?: number;
  hints?: number;
  solved?: number;
  total?: number;
}

function tierCodeFromLabel(rawLabel: string): TierCode | null {
  if (rawLabel.includes("Easy")) return "E";
  if (rawLabel.includes("Medium")) return "M";
  if (rawLabel.includes("Hard")) return "H";
  if (rawLabel.includes("Expert")) return "X";
  return null;
}

function formatTime(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${mins}:${String(secs).padStart(2, "0")}`;
}

function formatHints(hints: number): string {
  if (hints === 0) return "No hints";
  if (hints === 1) return "1 hint";
  return `${hints} hints`;
}

function parseHints(raw: string): number | null {
  if (/^no\s+hints$/i.test(raw)) return 0;
  const m = raw.match(/^(\d+)\s+hints?$/i);
  if (!m) return null;
  return Number.parseInt(m[1]!, 10);
}

function parseSeconds(raw: string): number | null {
  const m = raw.match(/^(\d+):(\d{2})$/);
  if (!m) return null;
  return Number.parseInt(m[1]!, 10) * 60 + Number.parseInt(m[2]!, 10);
}

function parseTierBody(code: TierCode, body: string): ParsedTier | null {
  const trimmed = body.trim();
  if (/^not\s+started$/i.test(trimmed)) {
    return { code, state: "not_started" };
  }
  if (/^in\s+progress$/i.test(trimmed)) {
    return { code, state: "progress" };
  }

  // Multi-variant partial: "1/2 solved"
  const partialMatch = trimmed.match(/^(\d+)\/(\d+)\s+solved$/i);
  if (partialMatch) {
    return {
      code,
      state: "partial",
      solved: Number.parseInt(partialMatch[1]!, 10),
      total: Number.parseInt(partialMatch[2]!, 10),
    };
  }

  // Multi-variant won with time: "2/2 — 1:20 (No hints)"
  const multiTimeMatch = trimmed.match(
    /^(\d+)\/(\d+)\s*[—–-]\s*(\d+:\d{2})\s*\(([^)]+)\)$/,
  );
  if (multiTimeMatch) {
    const seconds = parseSeconds(multiTimeMatch[3]!);
    const hints = parseHints(multiTimeMatch[4]!.trim());
    if (seconds === null || hints === null) return null;
    return {
      code,
      state: "won_time",
      solved: Number.parseInt(multiTimeMatch[1]!, 10),
      total: Number.parseInt(multiTimeMatch[2]!, 10),
      seconds,
      hints,
    };
  }

  // Multi-variant won without timer: "2/2 ✅ (No hints)"
  const multiCheckMatch = trimmed.match(
    /^(\d+)\/(\d+)\s*✅\s*\(([^)]+)\)$/u,
  );
  if (multiCheckMatch) {
    const hints = parseHints(multiCheckMatch[3]!.trim());
    if (hints === null) return null;
    return {
      code,
      state: "won_check",
      solved: Number.parseInt(multiCheckMatch[1]!, 10),
      total: Number.parseInt(multiCheckMatch[2]!, 10),
      hints,
    };
  }

  // Single-variant won with time: "0:42 (No hints)"
  const singleTimeMatch = trimmed.match(/^(\d+:\d{2})\s*\(([^)]+)\)$/);
  if (singleTimeMatch) {
    const seconds = parseSeconds(singleTimeMatch[1]!);
    const hints = parseHints(singleTimeMatch[2]!.trim());
    if (seconds === null || hints === null) return null;
    return { code, state: "won_time", seconds, hints };
  }

  // Single-variant won without timer: "✅ (No hints)"
  const singleCheckMatch = trimmed.match(/^✅\s*\(([^)]+)\)$/u);
  if (singleCheckMatch) {
    const hints = parseHints(singleCheckMatch[1]!.trim());
    if (hints === null) return null;
    return { code, state: "won_check", hints };
  }

  return null;
}

function formatTierLine(tier: ParsedTier): string {
  const label = TIER_META[tier.code].label;
  if (tier.state === "not_started") return `${label}: Not started`;
  if (tier.state === "progress") return `${label}: In progress`;
  if (tier.state === "partial") {
    return `${label}: ${tier.solved ?? 0}/${tier.total ?? 1} solved`;
  }
  const hintsStr = formatHints(tier.hints ?? 0);
  if (tier.total && tier.total > 1) {
    const frac = `${tier.solved ?? tier.total}/${tier.total}`;
    if (tier.state === "won_time") {
      return `${label}: ${frac} — ${formatTime(tier.seconds ?? 0)} (${hintsStr})`;
    }
    return `${label}: ${frac} ✅ (${hintsStr})`;
  }
  if (tier.state === "won_time") {
    return `${label}: ${formatTime(tier.seconds ?? 0)} (${hintsStr})`;
  }
  return `${label}: ✅ (${hintsStr})`;
}

function encodeTier(tier: ParsedTier): string {
  const vSuffix =
    tier.total && tier.total > 1
      ? `v${tier.solved ?? tier.total}-${tier.total}`
      : "";
  switch (tier.state) {
    case "won_time":
      return `${tier.code}t${tier.seconds ?? 0}h${tier.hints ?? 0}${vSuffix}`;
    case "won_check":
      return `${tier.code}ch${tier.hints ?? 0}${vSuffix}`;
    case "partial":
      return `${tier.code}i${tier.solved ?? 0}-${tier.total ?? 1}`;
    case "progress":
      return `${tier.code}p`;
    case "not_started":
      return `${tier.code}n`;
  }
}

function decodeTier(token: string): ParsedTier | null {
  const code = token[0] as TierCode;
  if (!TIER_ORDER.includes(code)) return null;
  const rest = token.slice(1);

  const timeM = rest.match(/^t(\d+)h(\d+)(?:v(\d+)-(\d+))?$/);
  if (timeM) {
    return {
      code,
      state: "won_time",
      seconds: Number.parseInt(timeM[1]!, 10),
      hints: Number.parseInt(timeM[2]!, 10),
      ...(timeM[3] && timeM[4]
        ? {
            solved: Number.parseInt(timeM[3], 10),
            total: Number.parseInt(timeM[4], 10),
          }
        : {}),
    };
  }
  const checkM = rest.match(/^ch(\d+)(?:v(\d+)-(\d+))?$/);
  if (checkM) {
    return {
      code,
      state: "won_check",
      hints: Number.parseInt(checkM[1]!, 10),
      ...(checkM[2] && checkM[3]
        ? {
            solved: Number.parseInt(checkM[2], 10),
            total: Number.parseInt(checkM[3], 10),
          }
        : {}),
    };
  }
  const partialM = rest.match(/^i(\d+)-(\d+)$/);
  if (partialM) {
    return {
      code,
      state: "partial",
      solved: Number.parseInt(partialM[1]!, 10),
      total: Number.parseInt(partialM[2]!, 10),
    };
  }
  if (rest === "p") return { code, state: "progress" };
  if (rest === "n") return { code, state: "not_started" };
  return null;
}

function summarizeTiers(tiers: ParsedTier[]): {
  solvedCount: number;
  totalCount: number;
  totalSeconds: number;
  allTimed: boolean;
  summaryLabel: string;
} {
  let solvedCount = 0;
  let totalCount = 0;
  let totalSeconds = 0;
  let wonTiers = 0;
  let timedTiers = 0;

  for (const t of tiers) {
    totalCount += 1;
    if (t.state === "won_time" || t.state === "won_check") {
      solvedCount += 1;
      wonTiers += 1;
      if (t.state === "won_time") {
        timedTiers += 1;
        totalSeconds += t.seconds ?? 0;
      }
    }
  }
  const allTimed = wonTiers > 0 && timedTiers === wonTiers;
  const summaryLabel = allTimed
    ? `${solvedCount}/${totalCount} (${formatTime(totalSeconds)})`
    : `${solvedCount}/${totalCount}`;
  return { solvedCount, totalCount, totalSeconds, allTimed, summaryLabel };
}

export const takesGame: GameDefinition = {
  slug: "takes",
  name: "Takes",
  url: "https://takes.clevergoat.com/",
  accentColor: "#16a34a",
  icon: "♟️",
  description:
    "Solve daily solitaire chess puzzles by capturing pieces until only one remains across Easy, Medium, Hard, and Expert tiers.",
  direction: "higher_better",
  maxScore: 4,
  epochDate: TAKES_EPOCH,
  notationVersion: 1,
  encodeNotation(parsed: NotationEncodeInput): string {
    const tiers: ParsedTier[] = [];
    for (const line of parsed.grid) {
      const m = line.match(TIER_LINE_RE);
      if (!m) return "";
      const code = tierCodeFromLabel(m[1]!);
      if (!code) return "";
      const tier = parseTierBody(code, m[2]!);
      if (!tier) return "";
      tiers.push(tier);
    }
    if (tiers.length === 0) return "";
    return `tk:${tiers.map(encodeTier).join("/")}`;
  },
  decodeNotation(notation: string, version = 1): DecodedScore | null {
    if (version !== 1 || !notation.startsWith("tk:")) return null;
    const rawTokens = notation.slice(3).split("/");
    if (rawTokens.length === 0) return null;
    const tiers: ParsedTier[] = [];
    for (const tok of rawTokens) {
      const decoded = decodeTier(tok);
      if (!decoded) return null;
      tiers.push(decoded);
    }
    const summary = summarizeTiers(tiers);
    return {
      summaryLabel: summary.summaryLabel,
      grid: tiers.map(formatTierLine),
      metadata: {
        solvedCount: summary.solvedCount,
        totalCount: summary.totalCount,
        ...(summary.allTimed ? { totalSeconds: summary.totalSeconds } : {}),
      },
    };
  },
  parse(rawText: string): ParsedScore | null {
    const text = normalizeShareText(rawText);
    const headerMatch = text.match(HEADER_RE);
    if (!headerMatch) return null;

    const puzzleNumber = parseFormattedInt(headerMatch[1]!);
    if (!Number.isFinite(puzzleNumber) || puzzleNumber <= 0) return null;

    const tiers: ParsedTier[] = [];
    for (const rawLine of text.split("\n")) {
      const line = rawLine.trim();
      const m = line.match(TIER_LINE_RE);
      if (!m) continue;
      const code = tierCodeFromLabel(m[1]!);
      if (!code) continue;
      const parsed = parseTierBody(code, m[2]!);
      if (parsed) tiers.push(parsed);
    }
    if (tiers.length === 0) return null;

    const puzzleDate = getPuzzleDateFromEpoch(TAKES_EPOCH, puzzleNumber);
    const summary = summarizeTiers(tiers);
    const grid = tiers.map(formatTierLine);

    const base: NotationEncodeInput = {
      gameSlug: "takes",
      puzzleNumber,
      puzzleDate,
      score: summary.solvedCount,
      maxScore: summary.totalCount,
      won: summary.solvedCount > 0,
      summaryLabel: summary.summaryLabel,
      grid,
      metadata: {
        solvedCount: summary.solvedCount,
        totalCount: summary.totalCount,
        ...(summary.allTimed ? { totalSeconds: summary.totalSeconds } : {}),
      },
    };
    const notation = this.encodeNotation(base);
    if (!notation.startsWith("tk:")) return null;

    return {
      ...base,
      notation,
      notationVersion: 1,
    };
  },
};
