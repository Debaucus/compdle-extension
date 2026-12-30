export type ThemeId = "morning" | "evening";

export const DEFAULT_THEME: ThemeId = "morning";

export const BRAND_TILE_COLORS = [
  "#4CA154",
  "#EA580C",
  "#0284C7",
  "#8B5CF6",
] as const;

export interface ThemeMeta {
  id: ThemeId;
  name: string;
  tagline: string;
  /** canvas, surface, primary brand, accent - for switcher preview */
  swatches: [string, string, string, string];
  /** mobile browser chrome colour */
  themeColor: string;
}

export const THEMES: readonly ThemeMeta[] = [
  {
    id: "morning",
    name: "Morning",
    tagline: "Warm porcelain and ceramic tiles.",
    swatches: ["#F7F5F0", "#FFFFFF", "#0275B3", "#EA580C"],
    themeColor: "#F7F5F0",
  },
  {
    id: "evening",
    name: "Evening",
    tagline: "Warm obsidian & calm night surfaces.",
    swatches: ["#141311", "#1D1C19", "#0EA5E9", "#F97316"],
    themeColor: "#141311",
  },
];

export interface ThemePalette {
  canvas: string;
  surface: string;
  sunken: string;
  ink: string;
  dim: string;
  faint: string;
  line: string;
  rule: string;
  brand: string;
  onbrand: string;
  accent: string;
  onaccent: string;
  hit: string;
  onhit: string;
  good: string;
  warn: string;
  bad: string;
  radiusCard: string;
  radiusCtl: string;
  borderWidth: string;
  shadowCard: string;
  shadowBtn: string;
  hoverBg: string;
}

export const THEME_PALETTES: Record<ThemeId, ThemePalette> = {
  morning: {
    canvas: "#f7f5f0",
    surface: "#ffffff",
    sunken: "#efece4",
    ink: "#181715",
    dim: "#5c5850",
    faint: "#7a746a",
    line: "#e5e0d5",
    rule: "#e8e3d8",
    brand: "#0275b3",
    onbrand: "#ffffff",
    accent: "#ea580c",
    onaccent: "#ffffff",
    hit: "#4ca154",
    onhit: "#ffffff",
    good: "#2f7d36",
    warn: "#9a5b00",
    bad: "#be1e3c",
    radiusCard: "16px",
    radiusCtl: "11px",
    borderWidth: "1px",
    shadowCard: "0 1px 0 #ddd7c9, 0 6px 18px -10px rgba(24, 23, 21, 0.14)",
    shadowBtn: "0 2px 0 #015482, 0 4px 12px -4px rgba(2, 117, 179, 0.32)",
    hoverBg: "rgba(24, 23, 21, 0.06)",
  },
  evening: {
    canvas: "#141311",
    surface: "#1d1c19",
    sunken: "#100f0d",
    ink: "#f5f3ee",
    dim: "#a8a298",
    faint: "#787268",
    line: "#2e2c26",
    rule: "#2a2822",
    brand: "#0ea5e9",
    onbrand: "#ffffff",
    accent: "#f97316",
    onaccent: "#141311",
    hit: "#4ca154",
    onhit: "#ffffff",
    good: "#5cb864",
    warn: "#eab308",
    bad: "#f87171",
    radiusCard: "16px",
    radiusCtl: "11px",
    borderWidth: "1px",
    shadowCard:
      "inset 0 1px 0 rgba(255, 255, 255, 0.04), 0 10px 24px -12px rgba(0, 0, 0, 0.65)",
    shadowBtn:
      "0 2px 0 rgba(0, 0, 0, 0.55), 0 4px 14px -4px rgba(14, 165, 233, 0.3)",
    hoverBg: "rgba(255, 255, 255, 0.08)",
  },
};

export function normalizeThemeId(value: unknown): ThemeId | null {
  if (value === "morning" || value === "evening") return value;
  if (value === "arcade" || value === "clubhouse") return "evening";
  return null;
}

export function resolveThemeId(value: unknown): ThemeId {
  return normalizeThemeId(value) ?? DEFAULT_THEME;
}

/**
 * Format an ISO YYYY-MM-DD date string into a localized human-friendly label
 * like "Mon · Nov 30" (or "Mon · Nov 30, 2025" when the year differs).
 */
export function formatDisplayDate(
  isoDate: string,
  locale = "en-US",
  options?: { includeYearIfDifferent?: boolean },
): string {
  const parts = isoDate.split("-").map(Number);
  if (parts.length !== 3 || parts.some((n) => !Number.isFinite(n))) {
    return isoDate;
  }
  const [y, m, d] = parts as [number, number, number];
  const date = new Date(Date.UTC(y, m - 1, d));
  if (Number.isNaN(date.getTime())) return isoDate;

  const weekday = new Intl.DateTimeFormat(locale, {
    weekday: "short",
    timeZone: "UTC",
  }).format(date);

  const includeYear =
    Boolean(options?.includeYearIfDifferent) && y !== new Date().getFullYear();

  const monthDay = new Intl.DateTimeFormat(locale, {
    month: "short",
    day: "numeric",
    ...(includeYear ? { year: "numeric" as const } : {}),
    timeZone: "UTC",
  }).format(date);

  return `${weekday} · ${monthDay}`;
}
