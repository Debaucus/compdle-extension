import {
  formatDurationSeconds,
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

const PIPS_HEADER_RE = /^Pips\s*#\s*((?:\d{1,3}(?:[,.'’ ]\d{3})+|\d+))/i;
const PIPS_TIER_RE =
  /^(?:Pips\s*#\s*(?:\d{1,3}(?:[,.'’ ]\d{3})+|\d+)\s+)?(Easy|Medium|Hard)\s*(?:[🟢🟡🔴]\s*)?(\d+:\d{2}(?::\d{2})?)(?:\s*🍪)?$/iu;
const PIPS_NOTATION_RE = /^([EMH]\d+c?)(?:\/([EMH]\d+c?))*$/;
const PIPS_TOKEN_RE = /^([EMH])(\d+)(c?)$/;
// Pips #1 launched globally on 2025-08-18, so puzzle #0 epoch is 2025-08-17
const PIPS_EPOCH = "2025-08-17";

interface PipsTier {
  difficulty: "Easy" | "Medium" | "Hard";
  seconds: number;
  cookie: boolean;
}

const TIER_ORDER = ["E", "M", "H"] as const;
type TierCode = (typeof TIER_ORDER)[number];

const CODE_TO_DIFFICULTY: Record<TierCode, PipsTier["difficulty"]> = {
  E: "Easy",
  M: "Medium",
  H: "Hard",
};

const DIFFICULTY_TO_CODE: Record<string, TierCode> = {
  easy: "E",
  medium: "M",
  hard: "H",
};

const TIER_EMOJI: Record<string, string> = {
  easy: "🟢",
  medium: "🟡",
  hard: "🔴",
};

function parseNotationTiers(notation: string): Map<TierCode, PipsTier> | null {
  if (!PIPS_NOTATION_RE.test(notation)) return null;
  const map = new Map<TierCode, PipsTier>();
  for (const part of notation.split("/")) {
    const m = part.match(PIPS_TOKEN_RE);
    if (!m) return null;
    const code = m[1] as TierCode;
    const seconds = Number.parseInt(m[2]!, 10);
    const cookie = m[3] === "c";
    map.set(code, {
      difficulty: CODE_TO_DIFFICULTY[code],
      seconds,
      cookie,
    });
  }
  return map.size > 0 ? map : null;
}

function encodeTierMap(map: Map<TierCode, PipsTier>): string {
  const parts: string[] = [];
  for (const code of TIER_ORDER) {
    const tier = map.get(code);
    if (!tier) continue;
    parts.push(`${code}${Math.max(0, Math.round(tier.seconds))}${tier.cookie ? "c" : ""}`);
  }
  return parts.join("/");
}

function buildPipsDisplay(tiers: PipsTier[]): {
  totalSeconds: number;
  summaryLabel: string;
  grid: string[];
} {
  const totalSeconds = tiers.reduce((sum, t) => sum + t.seconds, 0);
  const summaryLabel =
    tiers.length === 1
      ? `${tiers[0]!.difficulty} ${formatDurationSeconds(totalSeconds)}`
      : `${formatDurationSeconds(totalSeconds)} (${tiers.length}/3)`;
  const grid = tiers.map((t) => {
    const emoji = TIER_EMOJI[t.difficulty.toLowerCase()] ?? "";
    return `${emoji ? `${emoji} ` : ""}${t.difficulty} ${formatDurationSeconds(t.seconds)}${t.cookie ? " 🍪" : ""}`;
  });
  return { totalSeconds, summaryLabel, grid };
}

export const pipsGame: GameDefinition = {
  slug: "pips",
  name: "Pips",
  url: "https://www.nytimes.com/games/pips",
  accentColor: "#fb7185",
  icon: "🎲",
  description: "Place domino tiles so every color region hits its daily number rule.",
  direction: "lower_better",
  maxScore: 1800,
  epochDate: PIPS_EPOCH,
  notationVersion: 1,
  encodeNotation(parsed: NotationEncodeInput): string {
    const rawTiers = Array.isArray(parsed.metadata.tiers)
      ? (parsed.metadata.tiers as Array<{
          difficulty: string;
          seconds: number;
          cookie: boolean;
        }>)
      : [];
    const map = new Map<TierCode, PipsTier>();
    for (const t of rawTiers) {
      const code = DIFFICULTY_TO_CODE[t.difficulty.toLowerCase()];
      if (!code) continue;
      map.set(code, {
        difficulty: CODE_TO_DIFFICULTY[code],
        seconds: t.seconds,
        cookie: Boolean(t.cookie),
      });
    }
    return encodeTierMap(map);
  },
  decodeNotation(notation: string, version = 1): DecodedScore | null {
    if (version !== 1) return null;
    const map = parseNotationTiers(notation);
    if (!map) return null;
    const tiers: PipsTier[] = [];
    for (const code of TIER_ORDER) {
      const tier = map.get(code);
      if (tier) tiers.push(tier);
    }
    const { totalSeconds, summaryLabel, grid } = buildPipsDisplay(tiers);
    return {
      summaryLabel,
      grid,
      metadata: { tiers, totalSeconds },
    };
  },
  mergeNotation(existingNotation: string, incomingNotation: string, version = 1) {
    if (version !== 1) return null;
    const existing = parseNotationTiers(existingNotation);
    const incoming = parseNotationTiers(incomingNotation);
    if (!existing || !incoming) return null;

    const merged = new Map<TierCode, PipsTier>(existing);
    for (const [code, tier] of incoming.entries()) {
      merged.set(code, tier);
    }

    const notation = encodeTierMap(merged);
    let score = 0;
    for (const tier of merged.values()) {
      score += tier.seconds;
    }

    return {
      notation,
      score,
      maxScore: 1800,
      won: true,
    };
  },
  parse(rawText: string): ParsedScore | null {
    const text = normalizeShareText(rawText);
    const lines = text.split("\n").map((line) => line.trim()).filter(Boolean);
    if (lines.length === 0) return null;

    const headerMatch = lines[0]?.match(PIPS_HEADER_RE);
    if (!headerMatch) return null;

    const puzzleNumber = parseFormattedInt(headerMatch[1]!);
    const tierMap = new Map<TierCode, PipsTier>();

    for (const line of lines) {
      const m = line.match(PIPS_TIER_RE);
      if (!m) continue;
      const code = DIFFICULTY_TO_CODE[m[1]!.toLowerCase()];
      if (!code) continue;
      const seconds = parseDurationSeconds(m[2]!);
      if (seconds === null) continue;
      tierMap.set(code, {
        difficulty: CODE_TO_DIFFICULTY[code],
        seconds,
        cookie: line.includes("🍪"),
      });
    }

    if (tierMap.size === 0) return null;

    const tiers: PipsTier[] = [];
    for (const code of TIER_ORDER) {
      const tier = tierMap.get(code);
      if (tier) tiers.push(tier);
    }

    const { totalSeconds, summaryLabel, grid } = buildPipsDisplay(tiers);
    const base: NotationEncodeInput = {
      gameSlug: "pips",
      puzzleNumber,
      puzzleDate: getPuzzleDateFromEpoch(PIPS_EPOCH, puzzleNumber),
      score: totalSeconds,
      maxScore: 1800,
      won: true,
      summaryLabel,
      grid,
      metadata: {
        tiers,
        totalSeconds,
      },
    };
    const notation = this.encodeNotation(base);
    if (!PIPS_NOTATION_RE.test(notation)) return null;

    return {
      ...base,
      notation,
      notationVersion: 1,
    };
  },
};
