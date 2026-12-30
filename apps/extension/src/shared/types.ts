import {
  DEFAULT_THEME,
  normalizeLocale,
  resolveThemeId,
  type Locale,
  type ThemeId,
} from "@compdle/shared";

export type ThemeMode = ThemeId;
export const normalizeThemeMode = resolveThemeId;

export function detectDefaultExtensionTheme(): ThemeMode {
  try {
    if (
      typeof window !== "undefined" &&
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-color-scheme: dark)").matches
    ) {
      return "evening";
    }
  } catch {
    // Ignore when matchMedia is unavailable (e.g. service worker / tests)
  }
  return DEFAULT_THEME;
}

export type ExtensionLanguage = "auto" | Locale;

export function normalizeExtensionLanguage(value: unknown): ExtensionLanguage {
  if (value === "auto") return "auto";
  return normalizeLocale(value) ?? "auto";
}

export const COMPDLE_WEB_URL = "https://compdle.com";
export const COMPDLE_API_URL = "https://api.compdle.com";

export interface ExtensionUser {
  id: string;
  name: string;
  email?: string;
  isGuest?: boolean;
}

export interface AuthSession {
  token: string;
  user: ExtensionUser;
  expiresAt?: string;
  syncedFromWeb?: boolean;
}

export interface ExtensionSettings {
  autoCapture: boolean;
  autoSubmit: boolean;
  showInPageToast: boolean;
  showRemainingBadge: boolean;
  theme: ThemeMode;
  language: ExtensionLanguage;
}

export interface CachedDailySnapshot {
  date: string;
  trackedSlugs: string[];
  completedSlugs: string[];
  fetchedAt: number;
  syncRevision?: number;
}

export interface PendingScore {
  id: string;
  text: string;
  gameSlug: string;
  puzzleNumber: number;
  puzzleDate: string;
  summaryLabel: string;
  capturedAt: string;
  pageUrl?: string;
}

export interface RecentSubmission {
  id: string;
  gameSlug: string;
  puzzleNumber: number;
  puzzleDate: string;
  summaryLabel: string;
  submittedAt: string;
}

export interface ExtensionState {
  auth: AuthSession | null;
  settings: ExtensionSettings;
  pendingScores: PendingScore[];
  recentSubmissions: RecentSubmission[];
}

export const DEFAULT_SETTINGS: ExtensionSettings = {
  autoCapture: true,
  autoSubmit: true,
  showInPageToast: true,
  showRemainingBadge: true,
  theme: DEFAULT_THEME,
  language: "auto",
};

export const DEFAULT_STATE: ExtensionState = {
  auth: null,
  settings: DEFAULT_SETTINGS,
  pendingScores: [],
  recentSubmissions: [],
};
