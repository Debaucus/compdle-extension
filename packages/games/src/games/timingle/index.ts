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

// #1 launched on 2025-10-03, so puzzle #0 epoch is 2025-10-02
const TIMINGLE_EPOCH = "2025-10-02";

const HEADER_RE = /^Timingle\s+#((?:\d{1,3}(?:[,.'’ ]\d{3})+|\d+))\b/im;
const DIFF_RE = /^([+-])\s*(\d+(?:\.\d{1,2})?)\s*seconds?\b/im;
const NOTATION_RE = /^tm([+-]):(\d{1,5})$/;

export const timingleGame: GameDefinition = {
  slug: "timingle",
  name: "Timingle",
  url: "https://timingle.danielbrandao.dev/",
  accentColor: "#7c3aed",
  icon: "⏲️",
  description:
    "Stop the daily timer as close as possible to the target duration: scored by how many seconds you missed by.",
  direction: "lower_better",
  maxScore: 60,
  epochDate: TIMINGLE_EPOCH,
  notationVersion: 1,
  encodeNotation(parsed: NotationEncodeInput): string {
    const sign = parsed.metadata?.sign === "-" ? "-" : "+";
    const hundredths = Math.round(Math.abs(parsed.score) * 100);
    if (!Number.isFinite(hundredths) || hundredths < 0 || hundredths > 99999) return "";
    return `tm${sign}:${hundredths}`;
  },
  decodeNotation(notation: string, version = 1): DecodedScore | null {
    if (version !== 1) return null;
    const m = notation.match(NOTATION_RE);
    if (!m) return null;
    const sign = m[1] === "-" ? "-" : "+";
    const absSec = Number((Number.parseInt(m[2]!, 10) / 100).toFixed(2));
    const formatted = `${sign}${absSec.toFixed(2)}s`;
    return {
      summaryLabel: formatted,
      grid: [`${sign}${absSec.toFixed(2)} seconds`],
      metadata: { sign, absSec },
    };
  },
  parse(rawText: string): ParsedScore | null {
    const text = normalizeShareText(rawText);
    const hm = text.match(HEADER_RE);
    const dm = text.match(DIFF_RE);
    if (!hm || !dm) return null;
    const puzzleNumber = parseFormattedInt(hm[1]!);
    const sign = dm[1] === "-" ? "-" : "+";
    const absSec = Number(Number.parseFloat(dm[2]!).toFixed(2));
    if (!Number.isFinite(puzzleNumber) || puzzleNumber <= 0 || !Number.isFinite(absSec) || absSec < 0) {
      return null;
    }

    const base: NotationEncodeInput = {
      gameSlug: "timingle",
      puzzleNumber,
      puzzleDate: getPuzzleDateFromEpoch(TIMINGLE_EPOCH, puzzleNumber),
      score: absSec,
      maxScore: 60,
      won: true,
      summaryLabel: `${sign}${absSec.toFixed(2)}s`,
      grid: [`${sign}${absSec.toFixed(2)} seconds`],
      metadata: { sign, absSec },
    };
    const notation = this.encodeNotation(base);
    if (!NOTATION_RE.test(notation)) return null;
    return { ...base, notation, notationVersion: 1 };
  },
};
