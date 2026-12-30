export type ScoringDirection = "lower_better" | "higher_better" | "win_loss";

export interface DecodedScore {
  summaryLabel: string;
  grid: string[];
  metadata: Record<string, unknown>;
}

export interface ParsedScore {
  gameSlug: string;
  puzzleNumber: number;
  puzzleDate: string;
  score: number;
  maxScore: number;
  won: boolean;
  gaveUp?: boolean;
  summaryLabel: string;
  grid: string[];
  metadata: Record<string, unknown>;
  notation: string;
  notationVersion: number;
  puzzleTitle?: string;
}

export type NotationEncodeInput = Omit<
  ParsedScore,
  "notation" | "notationVersion" | "puzzleTitle"
>;

export interface GamePublicInfo {
  slug: string;
  name: string;
  url: string;
  accentColor: string;
  icon: string;
  description: string;
  direction: ScoringDirection;
  maxScore: number;
  epochDate: string;
  notationVersion: number;
  /**
   * Optional UTC hour (0-23) when a given puzzleDate unlocks globally.
   * When omitted, the game resets at the player's local midnight (00:00).
   */
  resetUtcHour?: number;
}

export interface ParseShareOptions {
  fallbackDate?: string;
}

export interface ComparableScore {
  won: boolean;
  score: number;
  gaveUp?: boolean;
  notation?: string | null;
  notationVersion?: number | null;
}

export interface GameDefinition extends GamePublicInfo {
  parse: (rawText: string, options?: ParseShareOptions) => ParsedScore | null;
  encodeNotation: (parsed: NotationEncodeInput) => string;
  decodeNotation: (notation: string, version?: number) => DecodedScore | null;
  mergeNotation?: (
    existingNotation: string,
    incomingNotation: string,
    version?: number,
  ) => {
    notation: string;
    score: number;
    maxScore: number;
    won: boolean;
  } | null;
  compareScores?: (a: ComparableScore, b: ComparableScore) => number;
}
