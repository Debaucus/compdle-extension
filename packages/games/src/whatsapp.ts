import { parseMultipleShareTexts } from "./registry.js";
import type { ParsedScore } from "./types.js";

export interface WhatsAppParsedEntry {
  sender: string;
  rawBody: string;
  scores: ParsedScore[];
}

export interface WhatsAppSenderSummary {
  sender: string;
  scoreCount: number;
  messageCount: number;
  gameCounts: Record<string, number>;
  earliestDate: string | null;
  latestDate: string | null;
  rawBodies: string[];
}

export interface WhatsAppChatParseResult {
  totalMessages: number;
  senders: WhatsAppSenderSummary[];
}

// Strip invisible directional / BOM markers that WhatsApp inserts around timestamps
const LEADING_MARKS_RE = /^[\u200e\u200f\u202a-\u202e\ufeff]+/;
const EDITED_SUFFIX_RE = /\s*(?:<This message was edited>|‎?<Media omitted>)\s*$/iu;

// iOS: [24/11/2026, 21:14:03] Sender: Body  (or [11/24/26, 9:14:03 PM] Sender: Body)
const IOS_LINE_RE =
  /^\[(\d{1,4}[\/.\-]\d{1,2}[\/.\-]\d{2,4}),?\s+(\d{1,2}:\d{2}(?::\d{2})?(?:[\s\u202f\u00a0]*(?:AM|PM|a\.?\s*m\.?|p\.?\s*m\.?))?)\]\s+([^:\n]+?):\s*(.*)$/i;

// Android: 24/11/2026, 21:14 - Sender: Body  (or 11/24/26, 9:14 PM - Sender: Body)
const ANDROID_LINE_RE =
  /^(\d{1,4}[\/.\-]\d{1,2}[\/.\-]\d{2,4}),?\s+(\d{1,2}:\d{2}(?::\d{2})?(?:[\s\u202f\u00a0]*(?:AM|PM|a\.?\s*m\.?|p\.?\s*m\.?))?)\s+[-–—]\s+([^:\n]+?):\s*(.*)$/i;

// System lines without a colon separator (e.g. "24/11/2026, 21:14 - Alice joined...")
const ANDROID_SYSTEM_LINE_RE =
  /^\d{1,4}[\/.\-]\d{1,2}[\/.\-]\d{2,4},?\s+\d{1,2}:\d{2}(?::\d{2})?(?:[\s\u202f\u00a0]*(?:AM|PM|a\.?\s*m\.?|p\.?\s*m\.?))?\s+[-–—]\s+/i;

const IOS_SYSTEM_LINE_RE =
  /^\[\d{1,4}[\/.\-]\d{1,2}[\/.\-]\d{2,4},?\s+\d{1,2}:\d{2}(?::\d{2})?(?:[\s\u202f\u00a0]*(?:AM|PM|a\.?\s*m\.?|p\.?\s*m\.?))?\]\s+/i;

function parseWhatsAppDate(raw: string): string | null {
  const parts = raw.split(/[\/.\-]/).map((p) => Number.parseInt(p, 10));
  if (parts.length !== 3 || parts.some((n) => !Number.isFinite(n))) {
    return null;
  }
  const [p0, p1, p2] = parts as [number, number, number];
  let year: number;
  let month: number;
  let day: number;
  if (p0 >= 1000) {
    year = p0;
    month = p1;
    day = p2;
  } else {
    year = p2 < 100 ? 2000 + p2 : p2;
    if (p0 > 12) {
      day = p0;
      month = p1;
    } else {
      month = p0;
      day = p1;
    }
  }
  if (month < 1 || month > 12 || day < 1 || day > 31) return null;
  const dt = new Date(Date.UTC(year, month - 1, day));
  if (
    dt.getUTCFullYear() !== year ||
    dt.getUTCMonth() !== month - 1 ||
    dt.getUTCDate() !== day
  ) {
    return null;
  }
  return dt.toISOString().slice(0, 10);
}

function matchWhatsAppHeader(
  rawLine: string,
):
  | { kind: "message"; sender: string; body: string; dateStr: string | null }
  | { kind: "system" }
  | null {
  const cleaned = rawLine.replace(LEADING_MARKS_RE, "");

  const iosMatch = cleaned.match(IOS_LINE_RE);
  if (iosMatch) {
    return {
      kind: "message",
      sender: iosMatch[3]!.replace(LEADING_MARKS_RE, "").trim(),
      body: iosMatch[4]!,
      dateStr: parseWhatsAppDate(iosMatch[1]!),
    };
  }

  const androidMatch = cleaned.match(ANDROID_LINE_RE);
  if (androidMatch) {
    return {
      kind: "message",
      sender: androidMatch[3]!.replace(LEADING_MARKS_RE, "").trim(),
      body: androidMatch[4]!,
      dateStr: parseWhatsAppDate(androidMatch[1]!),
    };
  }

  if (IOS_SYSTEM_LINE_RE.test(cleaned) || ANDROID_SYSTEM_LINE_RE.test(cleaned)) {
    return { kind: "system" };
  }

  return null;
}

/**
 * Parse a WhatsApp "Export Chat (.txt)" transcript locally, grouping multi-line
 * messages by sender and extracting only messages containing recognized Compdle game scores.
 */
export function parseWhatsAppChatExport(rawText: string): WhatsAppChatParseResult {
  const normalized = rawText.replace(/\r\n?|\u2028|\u2029/g, "\n");
  const lines = normalized.split("\n");

  const messages: Array<{
    sender: string;
    bodyLines: string[];
    dateStr: string | null;
  }> = [];
  let current: {
    sender: string;
    bodyLines: string[];
    dateStr: string | null;
  } | null = null;

  for (const line of lines) {
    const header = matchWhatsAppHeader(line);
    if (header?.kind === "message") {
      if (current) messages.push(current);
      current = {
        sender: header.sender,
        bodyLines: [header.body],
        dateStr: header.dateStr,
      };
    } else if (header?.kind === "system") {
      if (current) {
        messages.push(current);
        current = null;
      }
    } else if (current) {
      current.bodyLines.push(line);
    }
  }
  if (current) messages.push(current);

  const bySender = new Map<
    string,
    {
      sender: string;
      scoreCount: number;
      messageCount: number;
      gameCounts: Record<string, number>;
      earliestDate: string | null;
      latestDate: string | null;
      rawBodies: string[];
      seenKeys: Set<string>;
    }
  >();

  for (const msg of messages) {
    const body = msg.bodyLines
      .join("\n")
      .replace(LEADING_MARKS_RE, "")
      .replace(EDITED_SUFFIX_RE, "")
      .trim();
    if (!body) continue;

    const scores = parseMultipleShareTexts(
      body,
      msg.dateStr ? { fallbackDate: msg.dateStr } : undefined,
    );
    if (scores.length === 0) continue;

    let bucket = bySender.get(msg.sender);
    if (!bucket) {
      bucket = {
        sender: msg.sender,
        scoreCount: 0,
        messageCount: 0,
        gameCounts: {},
        earliestDate: null,
        latestDate: null,
        rawBodies: [],
        seenKeys: new Set(),
      };
      bySender.set(msg.sender, bucket);
    }

    let addedForMessage = false;
    for (const score of scores) {
      const key = `${score.gameSlug}:${score.puzzleNumber}`;
      // Always allow multi-tier games like Pips to merge across multiple messages,
      // while skipping exact duplicate reposts in the same chat unless needed.
      if (bucket.seenKeys.has(key) && score.gameSlug !== "pips") {
        continue;
      }
      bucket.seenKeys.add(key);
      bucket.scoreCount += 1;
      bucket.gameCounts[score.gameSlug] =
        (bucket.gameCounts[score.gameSlug] ?? 0) + 1;
      if (!bucket.earliestDate || score.puzzleDate < bucket.earliestDate) {
        bucket.earliestDate = score.puzzleDate;
      }
      if (!bucket.latestDate || score.puzzleDate > bucket.latestDate) {
        bucket.latestDate = score.puzzleDate;
      }
      addedForMessage = true;
    }

    if (addedForMessage) {
      bucket.messageCount += 1;
      bucket.rawBodies.push(body);
    }
  }

  const senders: WhatsAppSenderSummary[] = Array.from(bySender.values())
    .map(({ seenKeys: _seen, ...summary }) => summary)
    .sort((a, b) => b.scoreCount - a.scoreCount || a.sender.localeCompare(b.sender));

  return {
    totalMessages: messages.length,
    senders,
  };
}
