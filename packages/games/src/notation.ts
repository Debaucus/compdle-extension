/**
 * Shared helpers for encoding/decoding compact FEN-style ASCII game notations.
 */

export function encodeTokenRows(
  rows: string[],
  tokenToAscii: Readonly<Record<string, string>>,
): string {
  return rows
    .map((row) =>
      Array.from(row)
        .map((ch) => tokenToAscii[ch] ?? "")
        .join(""),
    )
    .filter(Boolean)
    .join("/");
}

export function decodeTokenRows(
  encoded: string,
  asciiToToken: Readonly<Record<string, string>>,
): string[] | null {
  if (!encoded) return null;
  const rows = encoded.split("/");
  const out: string[] = [];
  for (const row of rows) {
    if (!row) return null;
    let decoded = "";
    for (const ch of row) {
      const token = asciiToToken[ch];
      if (!token) return null;
      decoded += token;
    }
    out.push(decoded);
  }
  return out;
}

export function sanitizePuzzleTitle(raw: string | undefined): string | undefined {
  if (!raw) return undefined;
  const cleaned = raw
    .replace(/[\u0000-\u001F\u007F<>]/g, "")
    .replace(/^[“"]+|[”"]+$/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 80);
  return cleaned.length > 0 ? cleaned : undefined;
}

const DURATION_NOTATION_RE = /^t(\d+)$/;

export function encodeDurationNotation(seconds: number): string {
  return `t${Math.max(0, Math.round(seconds))}`;
}

export function decodeDurationNotation(
  notation: string,
  version: number,
  formatDuration: (seconds: number) => string,
): { summaryLabel: string; grid: string[]; metadata: Record<string, unknown> } | null {
  if (version !== 1) return null;
  const match = notation.match(DURATION_NOTATION_RE);
  if (!match) return null;
  const seconds = Number.parseInt(match[1]!, 10);
  return {
    summaryLabel: formatDuration(seconds),
    grid: [],
    metadata: { seconds },
  };
}
