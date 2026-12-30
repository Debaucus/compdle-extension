/**
 * Regex source string matching a plain or thousands-grouped integer across locales:
 * e.g. "2015", "2,015", "2 015", "2.015", "2'015", "2’015".
 * Uses only non-capturing groups so inserting it never shifts capture indices.
 */
export const FORMATTED_INT_SOURCE = "(?:\\d{1,3}(?:[,.'’ ]\\d{3})+|\\d+)";

/**
 * Cleanly parse integers that may contain locale thousand separators
 * (e.g., "1,245", "2 015", "2\u00a0015", "2\u202f015", "2.015", "2'015", "2’015").
 */
export function parseFormattedInt(value: string): number {
  return Number.parseInt(
    value.replace(/[,.'’\s\u00a0\u2002-\u200a\u202f\u205f]/g, ""),
    10,
  );
}

/**
 * Normalize a locale-formatted decimal string to ASCII digits with "." as the
 * decimal separator while preserving exact trailing zeros (e.g. "3.00" -> "3.00",
 * "1.234,50" -> "1234.50", "1 234,5" -> "1234.5").
 */
export function normalizeFormattedDecimalString(value: string): string {
  let cleaned = value.replace(/['’\s\u00a0\u2002-\u200a\u202f\u205f]/g, "");
  if (!cleaned) return "";

  const lastComma = cleaned.lastIndexOf(",");
  const lastDot = cleaned.lastIndexOf(".");

  if (lastComma !== -1 && lastDot !== -1) {
    if (lastComma > lastDot) {
      cleaned = cleaned.replace(/\./g, "").replace(",", ".");
    } else {
      cleaned = cleaned.replace(/,/g, "");
    }
  } else if (lastComma !== -1) {
    const commaCount = (cleaned.match(/,/g) ?? []).length;
    if (commaCount === 1 && !/^\d{1,3},\d{3}$/.test(cleaned)) {
      cleaned = cleaned.replace(",", ".");
    } else {
      cleaned = cleaned.replace(/,/g, "");
    }
  } else if (lastDot !== -1) {
    const dotCount = (cleaned.match(/\./g) ?? []).length;
    if (dotCount > 1) {
      cleaned = cleaned.replace(/\./g, "");
    }
  }

  return cleaned;
}

/**
 * Cleanly parse decimal numbers that may contain locale thousands or decimal separators
 * (e.g., "1,234.56", "1.234,56", "1 234,56", "1,25", "1'234.5").
 */
export function parseFormattedFloat(value: string): number {
  const cleaned = normalizeFormattedDecimalString(value);
  return cleaned ? Number.parseFloat(cleaned) : Number.NaN;
}

/**
 * Normalize localized digits (fullwidth ASCII, Arabic-Indic, Extended Arabic-Indic,
 * Devanagari, Bengali, Thai), fullwidth Latin letters, and locale numeric punctuation
 * (Arabic thousands/decimal separators, fullwidth comma/period) to ASCII equivalents.
 */
function normalizeLocaleAlphanumerics(text: string): string {
  return text.replace(
    /[\uFF10-\uFF19\uFF21-\uFF3A\uFF41-\uFF5A\uFF0C\uFF0E\u0660-\u0669\u066B\u066C\u06F0-\u06F9\u0966-\u096F\u09E6-\u09EF\u0E50-\u0E59]/g,
    (ch) => {
      const code = ch.charCodeAt(0);
      if (code === 0xff0c || code === 0x066c) return ",";
      if (code === 0xff0e || code === 0x066b) return ".";
      if (code >= 0xff10 && code <= 0xff5a) {
        return String.fromCharCode(code - 0xfee0);
      }
      if (code >= 0x0660 && code <= 0x0669) {
        return String.fromCharCode(code - 0x0660 + 0x30);
      }
      if (code >= 0x06f0 && code <= 0x06f9) {
        return String.fromCharCode(code - 0x06f0 + 0x30);
      }
      if (code >= 0x0966 && code <= 0x096f) {
        return String.fromCharCode(code - 0x0966 + 0x30);
      }
      if (code >= 0x09e6 && code <= 0x09ef) {
        return String.fromCharCode(code - 0x09e6 + 0x30);
      }
      if (code >= 0x0e50 && code <= 0x0e59) {
        return String.fromCharCode(code - 0x0e50 + 0x30);
      }
      return ch;
    },
  );
}

/**
 * Strip emoji variation selector-16 (U+FE0F) when matching emoji grid rows.
 */
export function stripEmojiVariationSelectors(text: string): string {
  return text.replace(/\uFE0F/g, "");
}

/**
 * Normalize line endings, Unicode composition (NFC), Unicode spaces, localized
 * digits/fullwidth Latin letters, and strip invisible formatting & bidi control marks.
 */
export function normalizeShareText(rawText: string): string {
  return normalizeLocaleAlphanumerics(rawText.normalize("NFC"))
    .replace(/\r\n?|\u2028|\u2029|\u0085/g, "\n")
    .replace(/[\u00a0\u2002-\u200a\u202f\u205f]/g, " ")
    .replace(/[\u061c\u200b-\u200f\u202a-\u202e\u2060\u2066-\u2069\ufeff]/g, "")
    .trim();
}

/**
 * Compute YYYY-MM-DD puzzle date by adding puzzleNumber days to the game's puzzle #0 epoch.
 */
export function getPuzzleDateFromEpoch(epochDate: string, puzzleNumber: number): string {
  const [year, month, day] = epochDate.split("-").map(Number);
  const utcMs = Date.UTC(year!, month! - 1, day! + puzzleNumber);
  return new Date(utcMs).toISOString().slice(0, 10);
}

/**
 * Compute the puzzle number for a YYYY-MM-DD date from puzzle #0 epoch.
 * Returns 0 if epochDate is unset or the target date precedes the epoch.
 */
export function getPuzzleNumberForDate(
  epochDate: string | undefined,
  dateStr: string,
): number {
  if (!epochDate) return 0;
  const [ey, em, ed] = epochDate.split("-").map(Number);
  const [ty, tm, td] = dateStr.split("-").map(Number);
  if (!ey || !em || !ed || !ty || !tm || !td) return 0;
  const epochMs = Date.UTC(ey, em - 1, ed);
  const targetMs = Date.UTC(ty, tm - 1, td);
  const diffDays = Math.round((targetMs - epochMs) / 86_400_000);
  return diffDays >= 0 ? diffDays : 0;
}

/**
 * Whether a daily puzzle existed on the given YYYY-MM-DD date.
 * Game epochs represent puzzle #0 (the day before puzzle #1 launched).
 */
export function isGameAvailableOnDate(
  epochDate: string | undefined,
  dateStr: string,
): boolean {
  if (!epochDate) return true;
  return getPuzzleNumberForDate(epochDate, dateStr) > 0;
}

const MONTH_NAMES: Record<string, number> = {
  // English
  january: 1,
  jan: 1,
  february: 2,
  feb: 2,
  march: 3,
  mar: 3,
  april: 4,
  apr: 4,
  may: 5,
  june: 6,
  jun: 6,
  july: 7,
  jul: 7,
  august: 8,
  aug: 8,
  september: 9,
  sep: 9,
  sept: 9,
  october: 10,
  oct: 10,
  november: 11,
  nov: 11,
  december: 12,
  dec: 12,
  // French
  janvier: 1,
  janv: 1,
  "février": 2,
  "févr": 2,
  fevrier: 2,
  fevr: 2,
  mars: 3,
  avril: 4,
  avr: 4,
  mai: 5,
  juin: 6,
  juillet: 7,
  juil: 7,
  "août": 8,
  aout: 8,
  septembre: 9,
  octobre: 10,
  novembre: 11,
  "décembre": 12,
  "déc": 12,
  decembre: 12,
  // Spanish
  enero: 1,
  ene: 1,
  febrero: 2,
  marzo: 3,
  abril: 4,
  abr: 4,
  mayo: 5,
  junio: 6,
  julio: 7,
  agosto: 8,
  ago: 8,
  septiembre: 9,
  setiembre: 9,
  octubre: 10,
  noviembre: 11,
  diciembre: 12,
  dic: 12,
  // German
  januar: 1,
  "jänner": 1,
  februar: 2,
  "märz": 3,
  "mär": 3,
  maerz: 3,
  juni: 6,
  juli: 7,
  oktober: 10,
  okt: 10,
  dezember: 12,
  dez: 12,
  // Italian
  gennaio: 1,
  gen: 1,
  febbraio: 2,
  aprile: 4,
  maggio: 5,
  mag: 5,
  giugno: 6,
  giu: 6,
  luglio: 7,
  lug: 7,
  settembre: 9,
  set: 9,
  ottobre: 10,
  ott: 10,
  dicembre: 12,
  // Portuguese
  janeiro: 1,
  fevereiro: 2,
  fev: 2,
  "março": 3,
  marco: 3,
  maio: 5,
  junho: 6,
  julho: 7,
  setembro: 9,
  outubro: 10,
  out: 10,
  dezembro: 12,
  // Dutch / Nordic
  januari: 1,
  februari: 2,
  maart: 3,
  mrt: 3,
  mei: 5,
  augustus: 8,
  maj: 5,
  augusti: 8,
  // Polish (nominative + genitive)
  styczeń: 1,
  stycznia: 1,
  sty: 1,
  luty: 2,
  lutego: 2,
  lut: 2,
  marzec: 3,
  marca: 3,
  kwiecień: 4,
  kwietnia: 4,
  kwi: 4,
  maja: 5,
  czerwiec: 6,
  czerwca: 6,
  cze: 6,
  lipiec: 7,
  lipca: 7,
  lip: 7,
  sierpień: 8,
  sierpnia: 8,
  sie: 8,
  wrzesień: 9,
  września: 9,
  wrz: 9,
  październik: 10,
  października: 10,
  paź: 10,
  listopad: 11,
  listopada: 11,
  lis: 11,
  grudzień: 12,
  grudnia: 12,
  gru: 12,
  // Russian (nominative + genitive + abbr)
  январь: 1,
  января: 1,
  янв: 1,
  февраль: 2,
  февраля: 2,
  фев: 2,
  февр: 2,
  март: 3,
  марта: 3,
  мар: 3,
  апрель: 4,
  апреля: 4,
  апр: 4,
  май: 5,
  мая: 5,
  июнь: 6,
  июня: 6,
  июн: 6,
  июль: 7,
  июля: 7,
  июл: 7,
  август: 8,
  августа: 8,
  авг: 8,
  сентябрь: 9,
  сентября: 9,
  сен: 9,
  сент: 9,
  октябрь: 10,
  октября: 10,
  окт: 10,
  ноябрь: 11,
  ноября: 11,
  ноя: 11,
  нояб: 11,
  декабрь: 12,
  декабря: 12,
  дек: 12,
  // Ukrainian (nominative + genitive + abbr)
  січень: 1,
  січня: 1,
  січ: 1,
  лютий: 2,
  лютого: 2,
  лют: 2,
  березень: 3,
  березня: 3,
  бер: 3,
  квітень: 4,
  квітня: 4,
  квіт: 4,
  травень: 5,
  травня: 5,
  трав: 5,
  червень: 6,
  червня: 6,
  черв: 6,
  липень: 7,
  липня: 7,
  лип: 7,
  серпень: 8,
  серпня: 8,
  серп: 8,
  вересень: 9,
  вересня: 9,
  вер: 9,
  жовтень: 10,
  жовтня: 10,
  жовт: 10,
  листопад: 11,
  листопада: 11,
  лист: 11,
  грудень: 12,
  грудня: 12,
  груд: 12,
  // Turkish
  ocak: 1,
  oca: 1,
  şubat: 2,
  subat: 2,
  şub: 2,
  nisan: 4,
  nis: 4,
  mayıs: 5,
  mayis: 5,
  haziran: 6,
  haz: 6,
  temmuz: 7,
  tem: 7,
  ağustos: 8,
  agustos: 8,
  ağu: 8,
  eylül: 9,
  eylul: 9,
  eyl: 9,
  ekim: 10,
  eki: 10,
  kasım: 11,
  kasim: 11,
  kas: 11,
  aralık: 12,
  aralik: 12,
  ara: 12,
  // Indonesian
  agustus: 8,
  agu: 8,
  desember: 12,
  des: 12,
  // Arabic (Gregorian)
  يناير: 1,
  فبراير: 2,
  مارس: 3,
  أبريل: 4,
  ابريل: 4,
  مايو: 5,
  يونيو: 6,
  يوليو: 7,
  أغسطس: 8,
  اغسطس: 8,
  سبتمبر: 9,
  أكتوبر: 10,
  اكتوبر: 10,
  نوفمبر: 11,
  ديسمبر: 12,
  // Hindi (Gregorian)
  जनवरी: 1,
  फ़रवरी: 2,
  फरवरी: 2,
  मार्च: 3,
  अप्रैल: 4,
  मई: 5,
  जून: 6,
  जुलाई: 7,
  अगस्त: 8,
  सितंबर: 9,
  सितम्बर: 9,
  अक्टूबर: 10,
  नवंबर: 11,
  नवम्बर: 11,
  दिसंबर: 12,
  दिसम्बर: 12,
  // Bengali (Gregorian)
  জানুয়ারি: 1,
  ফেব্রুয়ারি: 2,
  মার্চ: 3,
  এপ্রিল: 4,
  মে: 5,
  জুন: 6,
  জুলাই: 7,
  আগস্ট: 8,
  সেপ্টেম্বর: 9,
  অক্টোবর: 10,
  নভেম্বর: 11,
  ডিসেম্বর: 12,
  // Thai (Gregorian, abbreviated & full)
  มกราคม: 1,
  กุมภาพันธ์: 2,
  มีนาคม: 3,
  เมษายน: 4,
  พฤษภาคม: 5,
  มิถุนายน: 6,
  กรกฎาคม: 7,
  สิงหาคม: 8,
  กันยายน: 9,
  ตุลาคม: 10,
  พฤศจิกายน: 11,
  ธันวาคม: 12,
};

/**
 * Look up a localized month name or abbreviation (1-12) across all 21 supported languages.
 */
export function parseLocalizedMonthNumber(monthName: string): number | null {
  const cleaned = monthName
    .normalize("NFC")
    .trim()
    .replace(/\.$/, "")
    .toLowerCase();
  if (!cleaned) return null;
  if (MONTH_NAMES[cleaned]) return MONTH_NAMES[cleaned]!;
  // Vietnamese "Tháng 1" .. "Tháng 12" / "thg 1" .. "thg 12"
  const viMatch = cleaned.match(/^(?:tháng|thang|thg)\s*(\d{1,2})$/);
  if (viMatch) {
    const n = Number.parseInt(viMatch[1]!, 10);
    if (n >= 1 && n <= 12) return n;
  }
  return null;
}

/**
 * Resolve a localized month name + day (without year) against a reference YYYY-MM-DD date,
 * picking the most recent matching date on or before the reference date.
 */
export function resolveLocalizedMonthDay(
  monthName: string,
  dayStr: string,
  fallbackDate?: string,
): string | null {
  const month = parseLocalizedMonthNumber(monthName);
  const day = Number.parseInt(dayStr, 10);
  if (!month || !Number.isFinite(day) || day < 1 || day > 31) return null;
  const refIso =
    fallbackDate && /^\d{4}-\d{2}-\d{2}$/.test(fallbackDate)
      ? fallbackDate
      : new Date().toISOString().slice(0, 10);
  const [refY, refM, refD] = refIso.split("-").map(Number);
  if (!refY || !refM || !refD) return null;
  let year = refY;
  if (month > refM || (month === refM && day > refD)) year -= 1;
  return toIsoDate(year, month, day);
}

function toIsoDate(year: number, month: number, day: number): string | null {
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

/**
 * Extract a YYYY-MM-DD date from common share formats across locales:
 * - YYYY-MM-DD (including ?d=YYYY-MM-DD)
 * - YYYY年M月D日 (zh/ja) and YYYY년 M월 D일 (ko)
 * - MM/DD/YYYY (US NYT share format) or unambiguous DD/MM/YYYY (when first > 12)
 * - DD.MM.YYYY (European dot format)
 * - Month DD, YYYY or DD Month YYYY (with localized month names across 21 languages)
 */
export function parseDateFromText(text: string): string | null {
  const normalized = text.normalize("NFC");
  const isoMatch = normalized.match(/\b(\d{4})-(\d{2})-(\d{2})\b/);
  if (isoMatch) {
    const iso = toIsoDate(
      Number(isoMatch[1]),
      Number(isoMatch[2]),
      Number(isoMatch[3]),
    );
    if (iso) return iso;
  }

  const cjkMatch = normalized.match(/(\d{4})\s*年\s*(\d{1,2})\s*月\s*(\d{1,2})\s*日/);
  if (cjkMatch) {
    const iso = toIsoDate(
      Number(cjkMatch[1]),
      Number(cjkMatch[2]),
      Number(cjkMatch[3]),
    );
    if (iso) return iso;
  }

  const krMatch = normalized.match(/(\d{4})\s*년\s*(\d{1,2})\s*월\s*(\d{1,2})\s*일/);
  if (krMatch) {
    const iso = toIsoDate(
      Number(krMatch[1]),
      Number(krMatch[2]),
      Number(krMatch[3]),
    );
    if (iso) return iso;
  }

  const slashMatch = normalized.match(/\b(\d{1,2})\/(\d{1,2})\/(\d{4})\b/);
  if (slashMatch) {
    const first = Number(slashMatch[1]);
    const second = Number(slashMatch[2]);
    const year = Number(slashMatch[3]);
    const iso =
      first > 12 && second <= 12
        ? toIsoDate(year, second, first)
        : toIsoDate(year, first, second);
    if (iso) return iso;
  }

  const dotMatch = normalized.match(/\b(\d{1,2})\.(\d{1,2})\.(\d{4})\b/);
  if (dotMatch) {
    const first = Number(dotMatch[1]);
    const second = Number(dotMatch[2]);
    const year = Number(dotMatch[3]);
    const iso =
      toIsoDate(year, second, first) ??
      (second > 12 && first <= 12 ? toIsoDate(year, first, second) : null);
    if (iso) return iso;
  }

  // Vietnamese "DD tháng MM, YYYY" / "DD thg MM YYYY"
  const viDateMatch = normalized.match(
    /\b(\d{1,2})\s+(?:tháng|thang|thg)\s*(\d{1,2}),?\s+(\d{4})\b/i,
  );
  if (viDateMatch) {
    const iso = toIsoDate(
      Number(viDateMatch[3]),
      Number(viDateMatch[2]),
      Number(viDateMatch[1]),
    );
    if (iso) return iso;
  }

  const namedMatch = normalized.match(
    /(?:^|[^\p{L}\p{M}])([\p{L}\p{M}]+)\.?\s+(\d{1,2})(?:st|nd|rd|th)?,?\s+(\d{4})(?![\p{L}\d])/iu,
  );
  if (namedMatch) {
    const month = parseLocalizedMonthNumber(namedMatch[1]!);
    if (month) {
      const iso = toIsoDate(Number(namedMatch[3]), month, Number(namedMatch[2]));
      if (iso) return iso;
    }
  }

  const dayFirstMatch = normalized.match(
    /(?:^|[^\d])(\d{1,2})(?:st|nd|rd|th|\.)?\s+(?:de\s+)?([\p{L}\p{M}]+)\.?,?\s+(?:de\s+)?(\d{4})(?:\s*(?:р|г)\.?)?(?![\p{L}\d])/iu,
  );
  if (dayFirstMatch) {
    const month = parseLocalizedMonthNumber(dayFirstMatch[2]!);
    if (month) {
      const iso = toIsoDate(
        Number(dayFirstMatch[3]),
        month,
        Number(dayFirstMatch[1]),
      );
      if (iso) return iso;
    }
  }

  return null;
}

/**
 * Parse a solve duration such as "0:45", "1:02:15", or "45 seconds" into total seconds.
 */
export function parseDurationSeconds(value: string): number | null {
  const trimmed = value.trim();
  const hmsMatch = trimmed.match(/\b(\d+):(\d{2}):(\d{2})\b/);
  if (hmsMatch) {
    return (
      Number(hmsMatch[1]) * 3600 +
      Number(hmsMatch[2]) * 60 +
      Number(hmsMatch[3])
    );
  }
  const msMatch = trimmed.match(/\b(\d+):(\d{2})\b/);
  if (msMatch) {
    return Number(msMatch[1]) * 60 + Number(msMatch[2]);
  }
  const secMatch = trimmed.match(/\b(\d+)\s*(?:seconds?|secs?|s)\b/i);
  if (secMatch) {
    return Number(secMatch[1]);
  }
  return null;
}

/**
 * Format total seconds as M:SS (or H:MM:SS when >= 1 hour).
 */
export function formatDurationSeconds(totalSeconds: number): string {
  const safe = Math.max(0, Math.round(totalSeconds));
  const hours = Math.floor(safe / 3600);
  const mins = Math.floor((safe % 3600) / 60);
  const secs = safe % 60;
  if (hours > 0) {
    return `${hours}:${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
  }
  return `${mins}:${String(secs).padStart(2, "0")}`;
}

/**
 * Returns milliseconds remaining until a fixed-UTC-reset game unlocks for the given YYYY-MM-DD puzzleDate.
 * Returns 0 if the game resets at local midnight (resetUtcHour unset) or is already unlocked.
 */
export function getGameUnlockRemainingMs(
  resetUtcHour: number | undefined,
  puzzleDate: string,
  nowMs = Date.now(),
): number {
  if (resetUtcHour === undefined) return 0;
  const [year, month, day] = puzzleDate.split("-").map(Number);
  if (!year || !month || !day) return 0;
  const unlockMs = Date.UTC(year, month - 1, day, resetUtcHour, 0, 0);
  return Math.max(0, unlockMs - nowMs);
}

/**
 * Format remaining unlock milliseconds as a compact countdown (e.g. "1h 48m" or "12m").
 */
export function formatUnlockCountdown(remainingMs: number): string {
  const totalMinutes = Math.max(1, Math.ceil(remainingMs / 60_000));
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  if (hours > 0) {
    return minutes > 0 ? `${hours}h ${minutes}m` : `${hours}h`;
  }
  return `${minutes}m`;
}
