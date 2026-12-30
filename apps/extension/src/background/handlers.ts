import {
  extractShareTextMatches,
  getGame,
  getGameUnlockRemainingMs,
  parseMultipleShareTexts,
  type ParsedScore,
} from "@compdle/games";
import {
  ApiUnauthorizedError,
  exchangeWebCookieForToken,
  fetchDashboardSnapshot,
  fetchSyncStatus,
  giveUpExtensionScore,
  signInWithEmail,
  submitExtensionScore,
  type SubmittedScoreRecord,
} from "../shared/api.js";
import {
  getLocalDateString,
  type CaptureOutcome,
  type ConnectionStatusResponse,
  type RuntimeRequest,
  type RuntimeResponse,
  type TabPushMessage,
} from "../shared/messages.js";
import {
  clearCachedDailySnapshot,
  isRecentlySubmitted,
  loadCachedDailySnapshot,
  loadExtensionState,
  markRecentlySubmitted,
  prependRecentSubmissions,
  recordWebDataChanged,
  saveCachedDailySnapshot,
  saveExtensionState,
  setExtensionAuth,
  updateExtensionSettings,
  upsertPendingScore,
} from "../shared/storage.js";
import { resolveExtensionLocale } from "../shared/i18n.js";
import {
  COMPDLE_API_URL,
  COMPDLE_WEB_URL,
  type ExtensionState,
  type PendingScore,
  type RecentSubmission,
} from "../shared/types.js";

const COMPDLE_TAB_URLS = ["https://compdle.com/*"];

function buildDedupeKey(parsed: ParsedScore): string {
  return `${parsed.gameSlug}:${parsed.puzzleNumber}:${parsed.notation}`;
}

function buildPendingItem(
  parsed: ParsedScore,
  rawText: string,
  pageUrl?: string,
): PendingScore {
  return {
    id: `${parsed.gameSlug}:${parsed.puzzleNumber}:${Date.now()}`,
    text: rawText,
    gameSlug: parsed.gameSlug,
    puzzleNumber: parsed.puzzleNumber,
    puzzleDate: parsed.puzzleDate,
    summaryLabel: parsed.summaryLabel,
    capturedAt: new Date().toISOString(),
    pageUrl,
  };
}

function toRecentSubmission(
  score: SubmittedScoreRecord,
  summaryMap: Map<string, string>,
): RecentSubmission {
  const key = `${score.gameSlug}:${score.puzzleNumber}`;
  return {
    id: score.id,
    gameSlug: score.gameSlug,
    puzzleNumber: score.puzzleNumber,
    puzzleDate: score.puzzleDate,
    summaryLabel: summaryMap.get(key) ?? `${score.score}/${score.maxScore}`,
    submittedAt: new Date().toISOString(),
  };
}

export const DAILY_SYNC_ALARM = "compdle_daily_sync";
export const DAILY_SYNC_PERIOD_MINUTES = 10;
export const NEXT_UNLOCK_ALARM = "compdle_next_unlock";

export function computePlayableRemaining(
  trackedSlugs: readonly string[],
  completedSlugs: readonly string[],
  localToday: string,
  nowMs = Date.now(),
): { remainingCount: number; nextUnlockMs: number | null } {
  const uniqueTracked = new Set(trackedSlugs);
  const doneSet = new Set(completedSlugs);
  let remainingCount = 0;
  let nextUnlockMs: number | null = null;

  for (const slug of uniqueTracked) {
    if (doneSet.has(slug)) continue;
    const game = getGame(slug);
    const unlockMs = getGameUnlockRemainingMs(
      game?.resetUtcHour,
      localToday,
      nowMs,
    );
    if (unlockMs > 0) {
      nextUnlockMs =
        nextUnlockMs === null ? unlockMs : Math.min(nextUnlockMs, unlockMs);
    } else {
      remainingCount += 1;
    }
  }

  return { remainingCount, nextUnlockMs };
}

export async function updateBadge(
  pendingCount: number,
  remainingCount = 0,
  showRemainingBadge = true,
): Promise<void> {
  if (typeof chrome === "undefined" || !chrome.action) return;

  if (pendingCount > 0) {
    const text = String(Math.min(pendingCount, 99));
    await chrome.action.setBadgeText({ text }).catch(() => {});
    await chrome.action
      .setBadgeBackgroundColor({ color: "#EA580C" })
      .catch(() => {});
    await chrome.action
      .setBadgeTextColor?.({ color: "#FFFFFF" })
      ?.catch(() => {});
    return;
  }

  if (showRemainingBadge && remainingCount > 0) {
    const text = String(Math.min(remainingCount, 99));
    await chrome.action.setBadgeText({ text }).catch(() => {});
    await chrome.action
      .setBadgeBackgroundColor({ color: "#EAB308" })
      .catch(() => {});
    await chrome.action
      .setBadgeTextColor?.({ color: "#181715" })
      ?.catch(() => {});
    return;
  }

  await chrome.action.setBadgeText({ text: "" }).catch(() => {});
}

export async function scheduleBadgeAlarms(
  enabled: boolean,
  nextUnlockMs: number | null,
  nowMs = Date.now(),
): Promise<void> {
  if (typeof chrome === "undefined" || !chrome.alarms) return;
  if (!enabled) {
    await chrome.alarms.clear(DAILY_SYNC_ALARM).catch(() => {});
    await chrome.alarms.clear(NEXT_UNLOCK_ALARM).catch(() => {});
    return;
  }

  const existingDaily =
    typeof chrome.alarms.get === "function"
      ? await Promise.resolve(chrome.alarms.get(DAILY_SYNC_ALARM)).catch(
          () => undefined,
        )
      : undefined;
  if (
    !existingDaily ||
    existingDaily.periodInMinutes !== DAILY_SYNC_PERIOD_MINUTES
  ) {
    await Promise.resolve(
      chrome.alarms.create(DAILY_SYNC_ALARM, {
        periodInMinutes: DAILY_SYNC_PERIOD_MINUTES,
      }),
    ).catch(() => {});
  }

  const nextMidnight = new Date(nowMs);
  nextMidnight.setHours(24, 0, 0, 0);
  const nextMidnightMs = nextMidnight.getTime();
  const targetMs =
    nextUnlockMs !== null
      ? Math.min(nowMs + nextUnlockMs, nextMidnightMs) + 1500
      : nextMidnightMs + 1500;

  await Promise.resolve(
    chrome.alarms.create(NEXT_UNLOCK_ALARM, { when: targetMs }),
  ).catch(() => {});
}

export async function syncBadgeFromCache(
  providedState?: ExtensionState,
  nowMs = Date.now(),
): Promise<void> {
  const state = providedState ?? (await loadExtensionState());
  if (!state.auth || !state.settings.showRemainingBadge) {
    await updateBadge(state.pendingScores.length, 0, false);
    await scheduleBadgeAlarms(false, null, nowMs);
    return;
  }

  const localToday = getLocalDateString(new Date(nowMs));
  const cached = await loadCachedDailySnapshot();
  if (cached && cached.date === localToday) {
    const { remainingCount, nextUnlockMs } = computePlayableRemaining(
      cached.trackedSlugs,
      cached.completedSlugs,
      localToday,
      nowMs,
    );
    await updateBadge(state.pendingScores.length, remainingCount, true);
    await scheduleBadgeAlarms(true, nextUnlockMs, nowMs);
    return;
  }

  await updateBadge(state.pendingScores.length, 0, true);
  await scheduleBadgeAlarms(true, null, nowMs);
}

export async function refreshDailyBadge(nowMs = Date.now()): Promise<void> {
  const state = await loadExtensionState();
  if (!state.auth) {
    await clearCachedDailySnapshot();
    await syncBadgeFromCache(state, nowMs);
    return;
  }

  if (!state.settings.showRemainingBadge) {
    await syncBadgeFromCache(state, nowMs);
    return;
  }

  const localToday = getLocalDateString(new Date(nowMs));
  const cached = await loadCachedDailySnapshot();
  let latestSyncRevision: number | undefined;

  try {
    // Cheap revision check before hitting the 3 dashboard endpoints
    try {
      const status = await fetchSyncStatus(COMPDLE_API_URL, state.auth.token);
      latestSyncRevision = status.userRevision;
      if (
        cached &&
        cached.date === localToday &&
        typeof cached.syncRevision === "number" &&
        status.userRevision === cached.syncRevision
      ) {
        await syncBadgeFromCache(state, nowMs);
        return;
      }
    } catch (err) {
      if (err instanceof ApiUnauthorizedError) {
        throw err;
      }
      // Fall through to dashboard snapshot if /v1/sync/status unavailable
    }

    const snap = await fetchDashboardSnapshot(
      COMPDLE_API_URL,
      state.auth.token,
      localToday,
      Boolean(state.auth.user.isGuest),
    );
    const trackedSet = new Set<string>(snap.personalGames);
    for (const g of snap.groups) {
      for (const slug of g.gameSlugs) trackedSet.add(slug);
    }
    const completedSlugs = Array.from(
      new Set(snap.todayScores.map((s) => s.gameSlug)),
    );
    await saveCachedDailySnapshot({
      date: localToday,
      trackedSlugs: Array.from(trackedSet),
      completedSlugs,
      fetchedAt: nowMs,
      ...(latestSyncRevision !== undefined
        ? { syncRevision: latestSyncRevision }
        : {}),
    });
  } catch (err) {
    if (err instanceof ApiUnauthorizedError) {
      const cleared = await setExtensionAuth(null);
      await clearCachedDailySnapshot();
      await syncBadgeFromCache(cleared, nowMs);
      return;
    }
    // Keep last cached snapshot when offline or transient failure
  }

  await syncBadgeFromCache(state, nowMs);
}

export async function refreshBadgeIfCacheStale(nowMs = Date.now()): Promise<void> {
  const state = await loadExtensionState();
  if (!state.auth || !state.settings.showRemainingBadge) return;
  const localToday = getLocalDateString(new Date(nowMs));
  const cached = await loadCachedDailySnapshot();
  if (!cached || cached.date !== localToday) {
    await refreshDailyBadge(nowMs);
  }
}

export async function handleBadgeAlarm(
  alarmName: string,
  nowMs = Date.now(),
): Promise<void> {
  if (alarmName === DAILY_SYNC_ALARM) {
    await refreshDailyBadge(nowMs);
    return;
  }
  if (alarmName === NEXT_UNLOCK_ALARM) {
    const localToday = getLocalDateString(new Date(nowMs));
    const cached = await loadCachedDailySnapshot();
    if (cached && cached.date === localToday) {
      await syncBadgeFromCache(undefined, nowMs);
    } else {
      await refreshDailyBadge(nowMs);
    }
  }
}

async function notifyCompdleTabs(message: TabPushMessage): Promise<void> {
  if (typeof chrome === "undefined" || !chrome.tabs) return;
  try {
    const tabs = await chrome.tabs.query({ url: COMPDLE_TAB_URLS });
    await Promise.all(
      tabs
        .filter((t) => typeof t.id === "number")
        .map((t) => chrome.tabs.sendMessage(t.id!, message).catch(() => {})),
    );
  } catch {
    // Ignore tab notification errors
  }
}

async function persistPendingItems(
  state: ExtensionState,
  parsedItems: ParsedScore[],
  rawText: string,
  pageUrl?: string,
): Promise<{ nextState: ExtensionState; firstPending: PendingScore }> {
  let pending = state.pendingScores;
  let firstPending: PendingScore | null = null;
  for (const item of parsedItems) {
    const entry = buildPendingItem(item, rawText, pageUrl);
    if (!firstPending) firstPending = entry;
    pending = upsertPendingScore(pending, entry);
  }
  const nextState: ExtensionState = { ...state, pendingScores: pending };
  await saveExtensionState(nextState);
  await syncBadgeFromCache(nextState);
  return { nextState, firstPending: firstPending! };
}

async function executeSubmission(
  state: ExtensionState,
  text: string,
  parsedItems: ParsedScore[],
  pendingIdToRemove?: string,
): Promise<CaptureOutcome> {
  const locale = resolveExtensionLocale(state.settings.language);
  if (!state.auth) {
    const { firstPending } = await persistPendingItems(state, parsedItems, text);
    const first = parsedItems[0]!;
    return {
      status: "needs_login",
      pendingId: firstPending.id,
      summaryLabel: first.summaryLabel,
      gameSlug: first.gameSlug,
      puzzleNumber: first.puzzleNumber,
      webUrl: COMPDLE_WEB_URL,
      theme: state.settings.theme,
      locale,
    };
  }

  try {
    const res = await submitExtensionScore(COMPDLE_API_URL, state.auth.token, text);
    const summaryMap = new Map(
      parsedItems.map((p) => [`${p.gameSlug}:${p.puzzleNumber}`, p.summaryLabel]),
    );
    const submissions = res.scores.map((s) => toRecentSubmission(s, summaryMap));
    const submittedKeys = new Set(
      res.scores.map((s) => `${s.gameSlug}:${s.puzzleNumber}`),
    );

    const remainingPending = state.pendingScores.filter(
      (p) =>
        p.id !== pendingIdToRemove &&
        !submittedKeys.has(`${p.gameSlug}:${p.puzzleNumber}`),
    );
    const nextState: ExtensionState = {
      ...state,
      pendingScores: remainingPending,
      recentSubmissions: prependRecentSubmissions(
        state.recentSubmissions,
        submissions,
      ),
    };
    await saveExtensionState(nextState);
    await markRecentlySubmitted(parsedItems.map(buildDedupeKey));

    const nowMs = Date.now();
    const localToday = getLocalDateString(new Date(nowMs));
    const cachedDaily = await loadCachedDailySnapshot();
    if (cachedDaily && cachedDaily.date === localToday) {
      const todaySubmittedSlugs = res.scores
        .filter((s) => s.puzzleDate === localToday)
        .map((s) => s.gameSlug);
      if (todaySubmittedSlugs.length > 0) {
        await saveCachedDailySnapshot({
          ...cachedDaily,
          completedSlugs: Array.from(
            new Set([...cachedDaily.completedSlugs, ...todaySubmittedSlugs]),
          ),
          fetchedAt: nowMs,
        });
      }
    }
    await syncBadgeFromCache(nextState, nowMs);

    await notifyCompdleTabs({
      type: "EXT_SCORE_SUBMITTED",
      gameSlugs: Array.from(new Set(res.scores.map((s) => s.gameSlug))),
      count: res.scores.length,
    });

    return {
      status: "submitted",
      submissions,
      webUrl: COMPDLE_WEB_URL,
      showToast: state.settings.showInPageToast,
      theme: state.settings.theme,
      locale,
    };
  } catch (err) {
    if (err instanceof ApiUnauthorizedError) {
      const clearedState = await setExtensionAuth(null);
      const { firstPending } = await persistPendingItems(
        clearedState,
        parsedItems,
        text,
      );
      await notifyCompdleTabs({
        type: "EXT_SESSION_STATE",
        connected: false,
        user: null,
      });
      const first = parsedItems[0]!;
      return {
        status: "needs_login",
        pendingId: firstPending.id,
        summaryLabel: first.summaryLabel,
        gameSlug: first.gameSlug,
        puzzleNumber: first.puzzleNumber,
        webUrl: COMPDLE_WEB_URL,
        theme: clearedState.settings.theme,
        locale: resolveExtensionLocale(clearedState.settings.language),
      };
    }

    const { firstPending } = await persistPendingItems(state, parsedItems, text);
    return {
      status: "error",
      message: err instanceof Error ? err.message : "Could not submit score",
      pendingId: firstPending.id,
      webUrl: COMPDLE_WEB_URL,
      theme: state.settings.theme,
      locale,
    };
  }
}

export interface RuntimeMessageSender {
  id?: string;
  url?: string;
  tab?: {
    id?: number;
    url?: string;
  };
}

const COMPDLE_WEB_BRIDGE_ALLOWED_TYPES = new Set<RuntimeRequest["type"]>([
  "GET_CONNECTION_STATUS",
  "SYNC_FROM_WEB_SESSION",
  "SIGN_OUT",
  "UPDATE_SETTINGS",
  "SYNC_DAILY_SNAPSHOT",
  "WEB_DATA_CHANGED",
]);

const COMPDLE_WEB_BRIDGE_ALLOWED_SETTINGS = new Set(["theme", "language"]);

const GAME_BRIDGE_ALLOWED_TYPES = new Set<RuntimeRequest["type"]>([
  "CAPTURED_SHARE_TEXT",
  "SUBMIT_TEXT",
]);

function getUrlOrigin(rawUrl: string | undefined): string | null {
  if (!rawUrl) return null;
  try {
    return new URL(rawUrl).origin;
  } catch {
    return null;
  }
}

export function isAuthorizedSender(
  request: RuntimeRequest,
  sender?: RuntimeMessageSender,
): boolean {
  if (!sender) return true;

  const runtimeId =
    typeof chrome !== "undefined" ? chrome.runtime?.id : undefined;
  if (runtimeId && sender.id && sender.id !== runtimeId) {
    return false;
  }

  // Extension pages (popup) have no sender.tab
  if (!sender.tab) {
    const extBaseUrl =
      typeof chrome !== "undefined" &&
      typeof chrome.runtime?.getURL === "function"
        ? chrome.runtime.getURL("")
        : undefined;
    if (extBaseUrl && sender.url && !sender.url.startsWith(extBaseUrl)) {
      return false;
    }
    return true;
  }

  const tabOrigin = getUrlOrigin(sender.tab.url ?? sender.url);
  if (tabOrigin === COMPDLE_WEB_URL) {
    if (!COMPDLE_WEB_BRIDGE_ALLOWED_TYPES.has(request.type)) {
      return false;
    }
    if (request.type === "UPDATE_SETTINGS") {
      const keys = Object.keys(request.patch);
      return (
        keys.length > 0 &&
        keys.every((k) => COMPDLE_WEB_BRIDGE_ALLOWED_SETTINGS.has(k))
      );
    }
    return true;
  }

  return GAME_BRIDGE_ALLOWED_TYPES.has(request.type);
}

export async function handleRuntimeMessage(
  request: RuntimeRequest,
  sender?: RuntimeMessageSender,
): Promise<RuntimeResponse<unknown>> {
  if (sender && !isAuthorizedSender(request, sender)) {
    return {
      ok: false,
      error: "Unauthorized extension message sender",
    };
  }

  try {
    switch (request.type) {
      case "GET_STATE": {
        const state = await loadExtensionState();
        return { ok: true, data: state };
      }

      case "GET_CONNECTION_STATUS": {
        const state = await loadExtensionState();
        const status: ConnectionStatusResponse = {
          connected: Boolean(state.auth),
          user: state.auth?.user ?? null,
        };
        return { ok: true, data: status };
      }

      case "SIGN_IN_EMAIL": {
        const auth = await signInWithEmail(
          COMPDLE_API_URL,
          request.email,
          request.password,
        );
        const next = await setExtensionAuth(auth);
        await syncBadgeFromCache(next);
        await notifyCompdleTabs({
          type: "EXT_SESSION_STATE",
          connected: true,
          user: auth.user,
        });
        return { ok: true, data: next };
      }

      case "SYNC_FROM_WEB_SESSION": {
        const current = await loadExtensionState();
        const next: ExtensionState = {
          ...current,
          auth: {
            token: request.token,
            expiresAt: request.expiresAt,
            user: request.user,
            syncedFromWeb: true,
          },
        };
        await saveExtensionState(next);
        await syncBadgeFromCache(next);
        return { ok: true, data: next };
      }

      case "TRY_SYNC_FROM_BROWSER": {
        const state = await loadExtensionState();
        const exchanged = await exchangeWebCookieForToken(COMPDLE_API_URL);
        if (exchanged) {
          const next = await setExtensionAuth(exchanged);
          await syncBadgeFromCache(next);
          await notifyCompdleTabs({
            type: "EXT_SESSION_STATE",
            connected: true,
            user: exchanged.user,
          });
          return { ok: true, data: next };
        }
        await notifyCompdleTabs({ type: "EXT_REQUEST_TOKEN" });
        return { ok: true, data: state };
      }

      case "SIGN_OUT": {
        const next = await setExtensionAuth(null);
        await clearCachedDailySnapshot();
        await syncBadgeFromCache(next);
        if (!request.fromWeb) {
          await notifyCompdleTabs({
            type: "EXT_SESSION_STATE",
            connected: false,
            user: null,
          });
        }
        return { ok: true, data: next };
      }

      case "UPDATE_SETTINGS": {
        const next = await updateExtensionSettings(request.patch);
        await syncBadgeFromCache(next);
        return { ok: true, data: next };
      }

      case "CAPTURED_SHARE_TEXT": {
        const { parsed: parsedItems, matchedText } = extractShareTextMatches(
          request.text,
        );
        if (parsedItems.length === 0 || !matchedText) {
          return { ok: true, data: { status: "ignored" } satisfies CaptureOutcome };
        }

        const state = await loadExtensionState();
        const locale = resolveExtensionLocale(state.settings.language);

        const dedupeFlags = await Promise.all(
          parsedItems.map((item) => isRecentlySubmitted(buildDedupeKey(item))),
        );
        if (dedupeFlags.every(Boolean)) {
          const submissions: RecentSubmission[] = parsedItems.map((item) => ({
            id: `${item.gameSlug}:${item.puzzleNumber}`,
            gameSlug: item.gameSlug,
            puzzleNumber: item.puzzleNumber,
            puzzleDate: item.puzzleDate,
            summaryLabel: item.summaryLabel,
            submittedAt: new Date().toISOString(),
          }));
          return {
            ok: true,
            data: {
              status: "duplicate",
              submissions,
              webUrl: COMPDLE_WEB_URL,
              showToast: state.settings.showInPageToast,
              theme: state.settings.theme,
              locale,
            } satisfies CaptureOutcome,
          };
        }

        if (!state.auth) {
          const { firstPending } = await persistPendingItems(
            state,
            parsedItems,
            matchedText,
            request.pageUrl,
          );
          const first = parsedItems[0]!;
          return {
            ok: true,
            data: {
              status: "needs_login",
              pendingId: firstPending.id,
              summaryLabel: first.summaryLabel,
              gameSlug: first.gameSlug,
              puzzleNumber: first.puzzleNumber,
              webUrl: COMPDLE_WEB_URL,
              theme: state.settings.theme,
              locale,
            } satisfies CaptureOutcome,
          };
        }

        if (!state.settings.autoSubmit) {
          const { firstPending } = await persistPendingItems(
            state,
            parsedItems,
            matchedText,
            request.pageUrl,
          );
          const first = parsedItems[0]!;
          return {
            ok: true,
            data: {
              status: "needs_confirm",
              pendingId: firstPending.id,
              summaryLabel: first.summaryLabel,
              gameSlug: first.gameSlug,
              puzzleNumber: first.puzzleNumber,
              webUrl: COMPDLE_WEB_URL,
              theme: state.settings.theme,
              locale,
            } satisfies CaptureOutcome,
          };
        }

        const outcome = await executeSubmission(state, matchedText, parsedItems);
        return { ok: true, data: outcome };
      }

      case "SUBMIT_TEXT": {
        const { parsed: parsedItems, matchedText } = extractShareTextMatches(
          request.text,
        );
        if (parsedItems.length === 0 || !matchedText) {
          return {
            ok: false,
            error: "Could not recognize a supported Compdle game result.",
          };
        }
        const state = await loadExtensionState();
        const outcome = await executeSubmission(
          state,
          matchedText,
          parsedItems,
          request.pendingId,
        );
        return { ok: true, data: outcome };
      }

      case "GIVE_UP_SCORE": {
        const state = await loadExtensionState();
        if (!state.auth) {
          return { ok: false, error: "Sign in to mark a game as failed." };
        }
        try {
          const { score } = await giveUpExtensionScore(
            COMPDLE_API_URL,
            state.auth.token,
            request.gameSlug,
            request.puzzleDate,
          );
          const nowMs = Date.now();
          const localToday = getLocalDateString(new Date(nowMs));
          const cachedDaily = await loadCachedDailySnapshot();
          if (
            cachedDaily &&
            cachedDaily.date === localToday &&
            score.puzzleDate === localToday
          ) {
            await saveCachedDailySnapshot({
              ...cachedDaily,
              completedSlugs: Array.from(
                new Set([...cachedDaily.completedSlugs, score.gameSlug]),
              ),
              fetchedAt: nowMs,
            });
          }
          await syncBadgeFromCache(state, nowMs);
          await notifyCompdleTabs({
            type: "EXT_SCORE_SUBMITTED",
            gameSlugs: [score.gameSlug],
            count: 1,
          });
          return { ok: true, data: { score } };
        } catch (err) {
          if (err instanceof ApiUnauthorizedError) {
            const cleared = await setExtensionAuth(null);
            await clearCachedDailySnapshot();
            await syncBadgeFromCache(cleared);
            await notifyCompdleTabs({
              type: "EXT_SESSION_STATE",
              connected: false,
              user: null,
            });
            return { ok: false, error: "Session expired. Please sign in again." };
          }
          return {
            ok: false,
            error:
              err instanceof Error
                ? err.message
                : "Could not mark puzzle as failed.",
          };
        }
      }

      case "SUBMIT_ALL_PENDING": {
        const state = await loadExtensionState();
        if (!state.auth) {
          return { ok: false, error: "Sign in to submit queued scores." };
        }
        const pendingCopy = [...state.pendingScores];
        let submittedCount = 0;
        let lastError: string | null = null;
        for (const item of pendingCopy) {
          const fresh = await loadExtensionState();
          const parsed = parseMultipleShareTexts(item.text);
          if (parsed.length === 0) continue;
          const outcome = await executeSubmission(
            fresh,
            item.text,
            parsed,
            item.id,
          );
          if (outcome.status === "submitted") {
            submittedCount += outcome.submissions.length;
          } else if (outcome.status === "error") {
            lastError = outcome.message;
          } else if (outcome.status === "needs_login") {
            return { ok: false, error: "Session expired. Please sign in again." };
          }
        }
        if (lastError && submittedCount === 0) {
          return { ok: false, error: lastError };
        }
        const finalState = await loadExtensionState();
        return { ok: true, data: finalState };
      }

      case "DISMISS_PENDING": {
        const state = await loadExtensionState();
        const next: ExtensionState = {
          ...state,
          pendingScores: state.pendingScores.filter((p) => p.id !== request.id),
        };
        await saveExtensionState(next);
        await syncBadgeFromCache(next);
        return { ok: true, data: next };
      }

      case "CLEAR_RECENT": {
        const state = await loadExtensionState();
        const next: ExtensionState = { ...state, recentSubmissions: [] };
        await saveExtensionState(next);
        return { ok: true, data: next };
      }

      case "SYNC_DAILY_SNAPSHOT": {
        const nowMs = Date.now();
        await saveCachedDailySnapshot({
          date: request.date,
          trackedSlugs: Array.from(new Set(request.trackedSlugs)),
          completedSlugs: Array.from(new Set(request.completedSlugs)),
          fetchedAt: nowMs,
          ...(typeof request.syncRevision === "number"
            ? { syncRevision: request.syncRevision }
            : {}),
        });
        await syncBadgeFromCache(undefined, nowMs);
        return { ok: true, data: null };
      }

      case "WEB_DATA_CHANGED": {
        const nowMs = Date.now();
        await recordWebDataChanged({
          scopes: request.scopes,
          date: request.date,
          gameSlugs: request.gameSlugs,
          at: nowMs,
        });
        const shouldRefreshBadge = request.scopes.some((s) =>
          s === "scores" ||
          s === "games" ||
          s === "groups" ||
          s === "date_rollover" ||
          s === "all",
        );
        if (shouldRefreshBadge) {
          await refreshDailyBadge(nowMs);
        }
        return { ok: true, data: null };
      }
    }
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Extension error",
    };
  }
}
