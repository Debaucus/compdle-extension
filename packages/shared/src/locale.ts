export type Locale =
  | "en"
  | "es"
  | "fr"
  | "de"
  | "pt"
  | "it"
  | "nl"
  | "pl"
  | "ru"
  | "uk"
  | "ar"
  | "hi"
  | "bn"
  | "zh-CN"
  | "zh-TW"
  | "ja"
  | "ko"
  | "tr"
  | "id"
  | "vi"
  | "th";

export interface LocaleMeta {
  code: Locale;
  label: string;
  dir: "ltr" | "rtl";
}

export const SUPPORTED_LOCALES: readonly LocaleMeta[] = [
  { code: "en", label: "English", dir: "ltr" },
  { code: "es", label: "Español", dir: "ltr" },
  { code: "fr", label: "Français", dir: "ltr" },
  { code: "de", label: "Deutsch", dir: "ltr" },
  { code: "pt", label: "Português", dir: "ltr" },
  { code: "it", label: "Italiano", dir: "ltr" },
  { code: "nl", label: "Nederlands", dir: "ltr" },
  { code: "pl", label: "Polski", dir: "ltr" },
  { code: "ru", label: "Русский", dir: "ltr" },
  { code: "uk", label: "Українська", dir: "ltr" },
  { code: "ar", label: "العربية", dir: "rtl" },
  { code: "hi", label: "हिन्दी", dir: "ltr" },
  { code: "bn", label: "বাংলা", dir: "ltr" },
  { code: "zh-CN", label: "简体中文", dir: "ltr" },
  { code: "zh-TW", label: "繁體中文", dir: "ltr" },
  { code: "ja", label: "日本語", dir: "ltr" },
  { code: "ko", label: "한국어", dir: "ltr" },
  { code: "tr", label: "Türkçe", dir: "ltr" },
  { code: "id", label: "Bahasa Indonesia", dir: "ltr" },
  { code: "vi", label: "Tiếng Việt", dir: "ltr" },
  { code: "th", label: "ไทย", dir: "ltr" },
];

const EXACT_LOCALE_MAP = new Map<string, Locale>(
  SUPPORTED_LOCALES.map((l) => [l.code.toLowerCase(), l.code]),
);

/**
 * Normalize a BCP-47 language tag (e.g. "es-MX", "zh-Hant-TW", "pt_BR") into one
 * of Compdle's 21 supported locales, or null if unsupported.
 */
export function normalizeLocale(value: unknown): Locale | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim().replace(/_/g, "-").toLowerCase();
  if (!trimmed) return null;

  const exact = EXACT_LOCALE_MAP.get(trimmed);
  if (exact) return exact;

  if (
    trimmed.startsWith("zh-hant") ||
    trimmed.startsWith("zh-tw") ||
    trimmed.startsWith("zh-hk") ||
    trimmed.startsWith("zh-mo")
  ) {
    return "zh-TW";
  }
  if (
    trimmed === "zh" ||
    trimmed.startsWith("zh-hans") ||
    trimmed.startsWith("zh-cn") ||
    trimmed.startsWith("zh-sg")
  ) {
    return "zh-CN";
  }

  const rawPrimary = trimmed.split("-")[0];
  const primary = rawPrimary === "in" ? "id" : rawPrimary;
  return (primary ? EXACT_LOCALE_MAP.get(primary) : undefined) ?? null;
}

export function detectBrowserLocale(candidates?: readonly string[]): Locale {
  const nav = (
    globalThis as {
      navigator?: { languages?: readonly string[]; language?: string };
    }
  ).navigator;
  const list =
    candidates && candidates.length > 0
      ? candidates
      : nav
        ? [
            ...(Array.isArray(nav.languages) ? nav.languages : []),
            ...(nav.language ? [nav.language] : []),
          ]
        : [];
  for (const candidate of list) {
    const matched = normalizeLocale(candidate);
    if (matched) return matched;
  }
  return "en";
}

export function getLocaleDir(locale: Locale): "ltr" | "rtl" {
  return locale === "ar" ? "rtl" : "ltr";
}

export function localeToUrlSegment(locale: Locale): string {
  return locale === "en" ? "" : locale.toLowerCase();
}

export function localizeWebUrl(
  baseUrl: string,
  path: string,
  locale: Locale,
): string {
  const cleanBase = baseUrl.replace(/\/$/, "");
  const cleanPath = path.startsWith("/") ? path : `/${path}`;
  const seg = localeToUrlSegment(locale);
  if (!seg) return `${cleanBase}${cleanPath}`;
  return cleanPath === "/"
    ? `${cleanBase}/${seg}`
    : `${cleanBase}/${seg}${cleanPath}`;
}
