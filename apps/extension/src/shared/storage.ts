import {
  DEFAULT_SETTINGS,
  DEFAULT_STATE,
  detectDefaultExtensionTheme,
  normalizeExtensionLanguage,
  normalizeThemeMode,
  type AuthSession,
  type CachedDailySnapshot,
  type ExtensionSettings,
  type ExtensionState,
  type PendingScore,
  type RecentSubmission,
} from "./types.js";

export const STORAGE_KEY = "compdle_extension_state";
export const DAILY_CACHE_STORAGE_KEY = "compdle_extension_daily_cache";
export const LAST_WEB_CHANGE_STORAGE_KEY = "compdle_extension_last_web_change";
const DEDUPE_STORAGE_KEY = "compdle_extension_dedupe";
const DEDUPE_TTL_MS = 10 * 60 * 1000;
const MAX_PENDING = 50;
const MAX_RECENT = 20;

export async function loadExtensionState(): Promise<ExtensionState> {
  const data = await chrome.storage.local.get<{
    [STORAGE_KEY]?: Partial<ExtensionState>;
  }>(STORAGE_KEY);
  const stored = data[STORAGE_KEY];
  const fallbackTheme = detectDefaultExtensionTheme();
  if (!stored) {
    return {
      ...DEFAULT_STATE,
      settings: { ...DEFAULT_SETTINGS, theme: fallbackTheme },
    };
  }
  const s = stored.settings;
  return {
    auth: stored.auth ?? null,
    settings: {
      autoCapture: s?.autoCapture ?? DEFAULT_SETTINGS.autoCapture,
      autoSubmit: s?.autoSubmit ?? DEFAULT_SETTINGS.autoSubmit,
      showInPageToast: s?.showInPageToast ?? DEFAULT_SETTINGS.showInPageToast,
      showRemainingBadge: s?.showRemainingBadge ?? DEFAULT_SETTINGS.showRemainingBadge,
      theme: s?.theme !== undefined ? normalizeThemeMode(s.theme) : fallbackTheme,
      language: normalizeExtensionLanguage(s?.language),
    },
    pendingScores: Array.isArray(stored.pendingScores) ? stored.pendingScores : [],
    recentSubmissions: Array.isArray(stored.recentSubmissions)
      ? stored.recentSubmissions
      : [],
  };
}

export async function saveExtensionState(state: ExtensionState): Promise<void> {
  await chrome.storage.local.set({ [STORAGE_KEY]: state });
}

export async function updateExtensionSettings(
  patch: Partial<ExtensionSettings>,
): Promise<ExtensionState> {
  const raw = await chrome.storage.local.get<{
    [STORAGE_KEY]?: Partial<ExtensionState>;
  }>(STORAGE_KEY);
  const hasExplicitTheme = raw[STORAGE_KEY]?.settings?.theme !== undefined;
  const state = await loadExtensionState();
  const normalizedPatch: Partial<ExtensionSettings> = {
    ...patch,
    ...(patch.theme !== undefined
      ? { theme: normalizeThemeMode(patch.theme) }
      : {}),
    ...(patch.language !== undefined
      ? { language: normalizeExtensionLanguage(patch.language) }
      : {}),
  };
  const next: ExtensionState = {
    ...state,
    settings: { ...state.settings, ...normalizedPatch },
  };
  if (!hasExplicitTheme && patch.theme === undefined) {
    const settingsToPersist = { ...next.settings } as Partial<ExtensionSettings>;
    delete settingsToPersist.theme;
    await chrome.storage.local.set({
      [STORAGE_KEY]: { ...next, settings: settingsToPersist },
    });
    return next;
  }
  await saveExtensionState(next);
  return next;
}

export async function setExtensionAuth(
  auth: AuthSession | null,
): Promise<ExtensionState> {
  const state = await loadExtensionState();
  const next: ExtensionState = { ...state, auth };
  await saveExtensionState(next);
  return next;
}

export function upsertPendingScore(
  list: PendingScore[],
  item: PendingScore,
): PendingScore[] {
  const filtered = list.filter(
    (p) =>
      !(
        p.gameSlug === item.gameSlug &&
        p.puzzleNumber === item.puzzleNumber &&
        p.summaryLabel === item.summaryLabel
      ),
  );
  return [item, ...filtered].slice(0, MAX_PENDING);
}

export function prependRecentSubmissions(
  list: RecentSubmission[],
  items: RecentSubmission[],
): RecentSubmission[] {
  const keys = new Set(items.map((i) => `${i.gameSlug}:${i.puzzleNumber}`));
  const filtered = list.filter(
    (existing) => !keys.has(`${existing.gameSlug}:${existing.puzzleNumber}`),
  );
  return [...items, ...filtered].slice(0, MAX_RECENT);
}

export async function isRecentlySubmitted(
  dedupeKey: string,
  nowMs = Date.now(),
): Promise<boolean> {
  const res = await chrome.storage.local.get<{
    [DEDUPE_STORAGE_KEY]?: Record<string, number>;
  }>(DEDUPE_STORAGE_KEY);
  const map = res[DEDUPE_STORAGE_KEY] ?? {};
  const ts = map[dedupeKey];
  return typeof ts === "number" && nowMs - ts < DEDUPE_TTL_MS;
}

export async function markRecentlySubmitted(
  dedupeKeys: string[],
  nowMs = Date.now(),
): Promise<void> {
  const res = await chrome.storage.local.get<{
    [DEDUPE_STORAGE_KEY]?: Record<string, number>;
  }>(DEDUPE_STORAGE_KEY);
  const prev = res[DEDUPE_STORAGE_KEY] ?? {};
  const next: Record<string, number> = {};
  for (const [k, ts] of Object.entries(prev)) {
    if (nowMs - ts < DEDUPE_TTL_MS) {
      next[k] = ts;
    }
  }
  for (const key of dedupeKeys) {
    next[key] = nowMs;
  }
  await chrome.storage.local.set({ [DEDUPE_STORAGE_KEY]: next });
}

export async function loadCachedDailySnapshot(): Promise<CachedDailySnapshot | null> {
  const res = await chrome.storage.local.get<{
    [DAILY_CACHE_STORAGE_KEY]?: CachedDailySnapshot | null;
  }>(DAILY_CACHE_STORAGE_KEY);
  const snap = res[DAILY_CACHE_STORAGE_KEY];
  if (
    !snap ||
    typeof snap.date !== "string" ||
    !Array.isArray(snap.trackedSlugs) ||
    !Array.isArray(snap.completedSlugs)
  ) {
    return null;
  }
  return snap;
}

export async function saveCachedDailySnapshot(
  snapshot: CachedDailySnapshot,
): Promise<void> {
  await chrome.storage.local.set({ [DAILY_CACHE_STORAGE_KEY]: snapshot });
}

export async function clearCachedDailySnapshot(): Promise<void> {
  await chrome.storage.local.remove(DAILY_CACHE_STORAGE_KEY);
}

export async function recordWebDataChanged(payload: {
  scopes: string[];
  date?: string;
  gameSlugs?: string[];
  at?: number;
}): Promise<void> {
  await chrome.storage.local.set({
    [LAST_WEB_CHANGE_STORAGE_KEY]: {
      scopes: payload.scopes,
      date: payload.date,
      gameSlugs: payload.gameSlugs,
      at: payload.at ?? Date.now(),
    },
  });
}
