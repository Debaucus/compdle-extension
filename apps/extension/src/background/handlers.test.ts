import { beforeEach, describe, expect, it, vi } from "vitest";
import type {
  CaptureOutcome,
  ConnectionStatusResponse,
} from "../shared/messages.js";
import type { ExtensionState } from "../shared/types.js";
import {
  computePlayableRemaining,
  handleBadgeAlarm,
  handleRuntimeMessage,
  isAuthorizedSender,
  NEXT_UNLOCK_ALARM,
  refreshBadgeIfCacheStale,
  refreshDailyBadge,
  syncBadgeFromCache,
} from "./handlers.js";
import { saveCachedDailySnapshot } from "../shared/storage.js";

const WORDLE_SHARE =
  "Wordle 1,245 3/6\n\n⬛🟨⬛⬛⬛\n🟩🟩⬛🟨⬛\n🟩🟩🟩🟩🟩";

function installMockChrome() {
  const store = new Map<string, unknown>();
  const sentTabMessages: Array<{ tabId: number; message: unknown }> = [];
  const alarms = new Map<string, chrome.alarms.AlarmCreateInfo>();
  let badgeText = "";
  let badgeBgColor = "";
  let badgeTextColor = "";

  (globalThis as unknown as { chrome: unknown }).chrome = {
    storage: {
      local: {
        async get(keys?: string | string[] | Record<string, unknown> | null) {
          if (typeof keys === "string") {
            return keys in Object.fromEntries(store)
              ? { [keys]: store.get(keys) }
              : {};
          }
          return Object.fromEntries(store);
        },
        async set(items: Record<string, unknown>) {
          for (const [k, v] of Object.entries(items)) {
            store.set(k, v);
          }
        },
        async remove(keys: string | string[]) {
          const list = Array.isArray(keys) ? keys : [keys];
          for (const k of list) store.delete(k);
        },
      },
    },
    tabs: {
      async query() {
        return [{ id: 42, url: "https://compdle.com/daily" }];
      },
      async sendMessage(tabId: number, message: unknown) {
        sentTabMessages.push({ tabId, message });
      },
    },
    action: {
      async setBadgeText(details: { text: string }) {
        badgeText = details.text;
      },
      async setBadgeBackgroundColor(details: { color: string }) {
        badgeBgColor = details.color;
      },
      async setBadgeTextColor(details: { color: string }) {
        badgeTextColor = details.color;
      },
    },
    alarms: {
      create(name: string, alarmInfo: chrome.alarms.AlarmCreateInfo) {
        alarms.set(name, alarmInfo);
      },
      async clear(name: string) {
        return alarms.delete(name);
      },
    },
  };

  return {
    store,
    sentTabMessages,
    alarms,
    getBadgeText: () => badgeText,
    getBadgeBgColor: () => badgeBgColor,
    getBadgeTextColor: () => badgeTextColor,
  };
}

describe("extension background handlers", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it("defaults autoSubmit, showInPageToast, auto language, and morning theme to enabled on fresh state", async () => {
    installMockChrome();
    const res = await handleRuntimeMessage({ type: "GET_STATE" });
    expect(res.ok).toBe(true);
    if (res.ok) {
      const state = res.data as ExtensionState;
      expect(state.settings).toEqual({
        autoCapture: true,
        autoSubmit: true,
        showInPageToast: true,
        showRemainingBadge: true,
        theme: "morning",
        language: "auto",
      });
    }
  });

  it("ignores non-game clipboard text", async () => {
    installMockChrome();
    const res = await handleRuntimeMessage({
      type: "CAPTURED_SHARE_TEXT",
      text: "Just copying a regular paragraph of text",
    });
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.data).toEqual({ status: "ignored" });
    }
  });

  it("queues captured scores when signed out and flushes them after web sync", async () => {
    const mock = installMockChrome();

    // 1. Captured while logged out -> queued
    const captureRes = await handleRuntimeMessage({
      type: "CAPTURED_SHARE_TEXT",
      text: WORDLE_SHARE,
      pageUrl: "https://www.nytimes.com/games/wordle/index.html",
    });
    expect(captureRes.ok).toBe(true);
    if (captureRes.ok) {
      const outcome = captureRes.data as CaptureOutcome;
      expect(outcome.status).toBe("needs_login");
      if (outcome.status === "needs_login") {
        expect(outcome.theme).toBe("morning");
      }
    }
    expect(mock.getBadgeText()).toBe("1");

    // 2. Sync session from Compdle web tab
    const syncRes = await handleRuntimeMessage({
      type: "SYNC_FROM_WEB_SESSION",
      token: "session-token-123",
      user: { id: "u1", name: "Alice", email: "alice@example.com" },
    });
    expect(syncRes.ok).toBe(true);
    if (syncRes.ok) {
      const state = syncRes.data as ExtensionState;
      expect(state.auth?.token).toBe("session-token-123");
    }

    // 3. Flush queued scores via mock API
    const fetchSpy = vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(
        JSON.stringify({
          score: {
            id: "s1",
            gameSlug: "wordle",
            puzzleNumber: 1245,
            puzzleDate: "2024-11-15",
            score: 3,
            maxScore: 6,
            won: true,
            notation: "3:BYBBB/GGBYB/GGGGG",
            notationVersion: 1,
          },
          scores: [
            {
              id: "s1",
              gameSlug: "wordle",
              puzzleNumber: 1245,
              puzzleDate: "2024-11-15",
              score: 3,
              maxScore: 6,
              won: true,
              notation: "3:BYBBB/GGBYB/GGGGG",
              notationVersion: 1,
            },
          ],
        }),
        { status: 201, headers: { "Content-Type": "application/json" } },
      ),
    );

    const flushRes = await handleRuntimeMessage({ type: "SUBMIT_ALL_PENDING" });
    expect(flushRes.ok).toBe(true);
    if (flushRes.ok) {
      const state = flushRes.data as ExtensionState;
      expect(state.pendingScores).toHaveLength(0);
      expect(state.recentSubmissions).toHaveLength(1);
      expect(state.recentSubmissions[0]?.summaryLabel).toBe("3/6");
    }
    expect(mock.getBadgeText()).toBe("");
    expect(fetchSpy).toHaveBeenCalledWith(
      "https://api.compdle.com/v1/scores",
      expect.objectContaining({
        method: "POST",
        headers: expect.objectContaining({
          Authorization: "Bearer session-token-123",
        }),
      }),
    );
    expect(mock.sentTabMessages.some((m) => (m.message as { type: string }).type === "EXT_SCORE_SUBMITTED")).toBe(true);
  });

  it("auto-submits on share click, deduplicates repeats, and handles 401 expiry safely", async () => {
    installMockChrome();

    // Sign in via email
    vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          user: { id: "u1", name: "Alice", email: "alice@example.com" },
        }),
        {
          status: 200,
          headers: {
            "Content-Type": "application/json",
            "set-auth-token": "bearer-abc",
          },
        },
      ),
    );
    const loginRes = await handleRuntimeMessage({
      type: "SIGN_IN_EMAIL",
      email: "alice@example.com",
      password: "password1234",
    });
    expect(loginRes.ok).toBe(true);

    // Auto-submit succeeds
    vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          scores: [
            {
              id: "s1",
              gameSlug: "wordle",
              puzzleNumber: 1245,
              puzzleDate: "2024-11-15",
              score: 3,
              maxScore: 6,
              won: true,
              notation: "3:BYBBB/GGBYB/GGGGG",
              notationVersion: 1,
            },
          ],
        }),
        { status: 201, headers: { "Content-Type": "application/json" } },
      ),
    );
    const first = await handleRuntimeMessage({
      type: "CAPTURED_SHARE_TEXT",
      text: WORDLE_SHARE,
    });
    expect(first.ok).toBe(true);
    if (first.ok) {
      expect((first.data as CaptureOutcome).status).toBe("submitted");
    }

    // Immediate second copy of identical share text is deduplicated locally
    const second = await handleRuntimeMessage({
      type: "CAPTURED_SHARE_TEXT",
      text: WORDLE_SHARE,
    });
    expect(second.ok).toBe(true);
    if (second.ok) {
      expect((second.data as CaptureOutcome).status).toBe("duplicate");
    }

    // Another puzzle hits 401 -> clears auth and preserves score in pendingScores
    vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: { "Content-Type": "application/json" },
      }),
    );
    const third = await handleRuntimeMessage({
      type: "CAPTURED_SHARE_TEXT",
      text: "Wordle 1,246 4/6\n\n⬛🟨⬛⬛⬛\n🟩🟩⬛🟨⬛\n🟩🟩🟩⬛⬛\n🟩🟩🟩🟩🟩",
    });
    expect(third.ok).toBe(true);
    if (third.ok) {
      expect((third.data as CaptureOutcome).status).toBe("needs_login");
    }

    const stateRes = await handleRuntimeMessage({ type: "GET_STATE" });
    expect(stateRes.ok).toBe(true);
    if (stateRes.ok) {
      const state = stateRes.data as ExtensionState;
      expect(state.auth).toBeNull();
      expect(state.pendingScores).toHaveLength(1);
      expect(state.pendingScores[0]?.puzzleNumber).toBe(1246);
    }
  });

  it("supports manual confirm mode when autoSubmit is disabled", async () => {
    installMockChrome();
    await handleRuntimeMessage({
      type: "SYNC_FROM_WEB_SESSION",
      token: "tok",
      user: { id: "u1", name: "Alice" },
    });
    await handleRuntimeMessage({
      type: "UPDATE_SETTINGS",
      patch: { autoSubmit: false, theme: "evening" },
    });

    const capture = await handleRuntimeMessage({
      type: "CAPTURED_SHARE_TEXT",
      text: WORDLE_SHARE,
    });
    expect(capture.ok).toBe(true);
    if (capture.ok) {
      const outcome = capture.data as CaptureOutcome;
      expect(outcome.status).toBe("needs_confirm");
      if (outcome.status === "needs_confirm") {
        expect(outcome.theme).toBe("evening");
      }
    }
  });

  it("normalizes legacy stored themes to morning or evening", async () => {
    const mock = installMockChrome();
    mock.store.set("compdle_extension_state", {
      settings: { autoSubmit: true, showInPageToast: true, theme: "arcade" },
    });
    const eveningRes = await handleRuntimeMessage({ type: "GET_STATE" });
    expect(eveningRes.ok).toBe(true);
    if (eveningRes.ok) {
      expect((eveningRes.data as ExtensionState).settings.theme).toBe("evening");
      expect((eveningRes.data as ExtensionState).settings.showRemainingBadge).toBe(true);
    }

    mock.store.set("compdle_extension_state", {
      settings: { autoSubmit: true, showInPageToast: true, theme: "playroom" },
    });
    const morningRes = await handleRuntimeMessage({ type: "GET_STATE" });
    expect(morningRes.ok).toBe(true);
    if (morningRes.ok) {
      expect((morningRes.data as ExtensionState).settings.theme).toBe("morning");
    }
  });

  it("supports explicit language setting and falls back invalid languages to auto", async () => {
    installMockChrome();

    await handleRuntimeMessage({
      type: "UPDATE_SETTINGS",
      patch: { language: "ja" },
    });
    const jaCapture = await handleRuntimeMessage({
      type: "CAPTURED_SHARE_TEXT",
      text: WORDLE_SHARE,
    });
    expect(jaCapture.ok).toBe(true);
    if (jaCapture.ok) {
      const outcome = jaCapture.data as CaptureOutcome;
      expect(outcome.status).toBe("needs_login");
      if (outcome.status === "needs_login") {
        expect(outcome.locale).toBe("ja");
      }
    }

    const badUpdate = await handleRuntimeMessage({
      type: "UPDATE_SETTINGS",
      patch: { language: "xx-invalid" as ExtensionState["settings"]["language"] },
    });
    expect(badUpdate.ok).toBe(true);
    if (badUpdate.ok) {
      expect((badUpdate.data as ExtensionState).settings.language).toBe("auto");
    }
  });

  it("excludes locked UTC-reset games from the yellow remaining badge and schedules an unlock alarm", async () => {
    const mock = installMockChrome();
    // 02:00 UTC on 2026-12-01 -> Krillion (resetUtcHour: 5) is still locked for 3h
    const lockedNow = Date.UTC(2026, 11, 1, 2, 0, 0);
    const localToday = "2026-12-01";

    const lockedResult = computePlayableRemaining(
      ["wordle", "connections", "krillion"],
      ["wordle"],
      localToday,
      lockedNow,
    );
    expect(lockedResult.remainingCount).toBe(1); // Only connections is unlocked
    expect(lockedResult.nextUnlockMs).toBe(3 * 60 * 60 * 1000);

    await handleRuntimeMessage({
      type: "SYNC_FROM_WEB_SESSION",
      token: "tok",
      user: { id: "u1", name: "Alice" },
    });
    await saveCachedDailySnapshot({
      date: localToday,
      trackedSlugs: ["wordle", "connections", "krillion"],
      completedSlugs: ["wordle"],
      fetchedAt: lockedNow,
    });

    await syncBadgeFromCache(undefined, lockedNow);
    expect(mock.getBadgeText()).toBe("1");
    expect(mock.getBadgeBgColor()).toBe("#EAB308");
    expect(mock.getBadgeTextColor()).toBe("#181715");
    expect(mock.alarms.has(NEXT_UNLOCK_ALARM)).toBe(true);

    // If only locked games remain, the badge clears cleanly (no un-clearable notification)
    await saveCachedDailySnapshot({
      date: localToday,
      trackedSlugs: ["wordle", "connections", "krillion"],
      completedSlugs: ["wordle", "connections"],
      fetchedAt: lockedNow,
    });
    await syncBadgeFromCache(undefined, lockedNow);
    expect(mock.getBadgeText()).toBe("");

    // Once 05:00+ UTC arrives, unlock alarm shows Krillion as playable (count 1)
    const unlockedNow = Date.UTC(2026, 11, 1, 5, 1, 0);
    await handleBadgeAlarm(NEXT_UNLOCK_ALARM, unlockedNow);
    expect(mock.getBadgeText()).toBe("1");
    expect(mock.getBadgeBgColor()).toBe("#EAB308");
  });

  it("prioritizes tangerine pending badge over yellow remaining, respects setting toggle, and clears on sign-out", async () => {
    const mock = installMockChrome();
    const today = new Date();
    const localToday = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;

    await handleRuntimeMessage({
      type: "SYNC_FROM_WEB_SESSION",
      token: "tok",
      user: { id: "u1", name: "Alice" },
    });
    await handleRuntimeMessage({
      type: "SYNC_DAILY_SNAPSHOT",
      date: localToday,
      trackedSlugs: ["wordle", "connections", "strands"],
      completedSlugs: [],
    });
    expect(mock.getBadgeText()).toBe("3");
    expect(mock.getBadgeBgColor()).toBe("#EAB308");

    // Submitting a score decrements the cached remaining badge immediately
    vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          scores: [
            {
              id: "s1",
              gameSlug: "wordle",
              puzzleNumber: 1245,
              puzzleDate: localToday,
              score: 3,
              maxScore: 6,
              won: true,
              notation: "3:BYBBB/GGBYB/GGGGG",
              notationVersion: 1,
            },
          ],
        }),
        { status: 201, headers: { "Content-Type": "application/json" } },
      ),
    );
    await handleRuntimeMessage({ type: "SUBMIT_TEXT", text: WORDLE_SHARE });
    expect(mock.getBadgeText()).toBe("2");
    expect(mock.getBadgeBgColor()).toBe("#EAB308");

    // Queued unsubmitted capture overrides yellow badge with tangerine
    await handleRuntimeMessage({
      type: "UPDATE_SETTINGS",
      patch: { autoSubmit: false },
    });
    await handleRuntimeMessage({
      type: "CAPTURED_SHARE_TEXT",
      text: "Connections\nPuzzle #523\n🟪🟪🟪🟪\n🟦🟦🟦🟦\n🟩🟩🟩🟩\n🟨🟨🟨🟨",
    });
    expect(mock.getBadgeText()).toBe("1");
    expect(mock.getBadgeBgColor()).toBe("#EA580C");
    expect(mock.getBadgeTextColor()).toBe("#FFFFFF");

    // Dismissing queued score restores the yellow remaining count
    const stRes = await handleRuntimeMessage({ type: "GET_STATE" });
    const pendingId = (stRes.ok && (stRes.data as ExtensionState).pendingScores[0]?.id) || "";
    await handleRuntimeMessage({ type: "DISMISS_PENDING", id: pendingId });
    expect(mock.getBadgeText()).toBe("2");
    expect(mock.getBadgeBgColor()).toBe("#EAB308");

    // Disabling setting hides badge immediately
    await handleRuntimeMessage({
      type: "UPDATE_SETTINGS",
      patch: { showRemainingBadge: false },
    });
    expect(mock.getBadgeText()).toBe("");

    // Re-enable then sign out -> clears badge
    await handleRuntimeMessage({
      type: "UPDATE_SETTINGS",
      patch: { showRemainingBadge: true },
    });
    expect(mock.getBadgeText()).toBe("2");
    await handleRuntimeMessage({ type: "SIGN_OUT" });
    expect(mock.getBadgeText()).toBe("");
  });

  it("refreshes the badge via API only when today's cache is missing or stale", async () => {
    const mock = installMockChrome();
    const nowMs = Date.UTC(2026, 11, 1, 12, 0, 0);

    await handleRuntimeMessage({
      type: "SYNC_FROM_WEB_SESSION",
      token: "tok",
      user: { id: "u1", name: "Alice" },
    });

    const fetchSpy = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            serverTime: "2026-12-01T10:00:00.000Z",
            userRevision: 5,
            scopes: { scores: 2, games: 1, groups: 1, presets: 0, profile: 1 },
            groupRevisions: {},
          }),
          { status: 200, headers: { "Content-Type": "application/json" } },
        ),
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ groups: [] }), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        }),
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ gameSlugs: ["wordle", "connections"] }), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        }),
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            scores: [{ id: "s1", gameSlug: "wordle", puzzleNumber: 1, puzzleDate: "2026-12-01", score: 3, maxScore: 6, won: true, notation: "3:GGGGG", notationVersion: 1 }],
          }),
          { status: 200, headers: { "Content-Type": "application/json" } },
        ),
      );

    await refreshBadgeIfCacheStale(nowMs);
    expect(fetchSpy).toHaveBeenCalledTimes(4);
    expect(mock.getBadgeText()).toBe("1");
    expect(mock.getBadgeBgColor()).toBe("#EAB308");

    // Calling again on the same local date reuses the cache without fetching
    await refreshBadgeIfCacheStale(nowMs + 60_000);
    expect(fetchSpy).toHaveBeenCalledTimes(4);

    // Warm alarm refresh checks /v1/sync/status only and skips dashboard fetch when revision unchanged
    fetchSpy.mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          serverTime: "2026-12-01T10:30:00.000Z",
          userRevision: 5,
          scopes: { scores: 2, games: 1, groups: 1, presets: 0, profile: 1 },
          groupRevisions: {},
        }),
        { status: 200, headers: { "Content-Type": "application/json" } },
      ),
    );
    await refreshDailyBadge(nowMs + 1_800_000);
    expect(fetchSpy).toHaveBeenCalledTimes(5);
  });

  it("strips unrelated surrounding text before storing pending scores or sending to API", async () => {
    installMockChrome();
    const noisyText = `unrelated prefix\n\n${WORDLE_SHARE}\n\ntrailing secret`;

    // Signed out -> pendingScores stores only the matched Wordle block
    const queued = await handleRuntimeMessage({
      type: "CAPTURED_SHARE_TEXT",
      text: noisyText,
    });
    expect(queued.ok).toBe(true);
    const stRes = await handleRuntimeMessage({ type: "GET_STATE" });
    expect(stRes.ok).toBe(true);
    if (stRes.ok) {
      const pending = (stRes.data as ExtensionState).pendingScores[0];
      expect(pending?.text).toBe(WORDLE_SHARE);
      expect(pending?.text).not.toContain("unrelated prefix");
      expect(pending?.text).not.toContain("trailing secret");
    }

    // Signed in -> fetch body sent to /v1/scores contains only the matched Wordle block
    await handleRuntimeMessage({
      type: "SYNC_FROM_WEB_SESSION",
      token: "tok",
      user: { id: "u1", name: "Alice" },
    });
    let sentBody = "";
    vi.spyOn(globalThis, "fetch").mockImplementationOnce(async (_url, init) => {
      sentBody = String(init?.body ?? "");
      return new Response(
        JSON.stringify({
          scores: [
            {
              id: "s1",
              gameSlug: "wordle",
              puzzleNumber: 1245,
              puzzleDate: "2024-11-15",
              score: 3,
              maxScore: 6,
              won: true,
              notation: "3:BYBBB,GGBYB,GGGGG",
              notationVersion: 1,
            },
          ],
        }),
        { status: 201, headers: { "Content-Type": "application/json" } },
      );
    });

    const submitted = await handleRuntimeMessage({
      type: "CAPTURED_SHARE_TEXT",
      text: noisyText,
    });
    expect(submitted.ok).toBe(true);
    const parsedBody = JSON.parse(sentBody) as { text: string };
    expect(parsedBody.text).toBe(WORDLE_SHARE);
    expect(parsedBody.text).not.toContain("unrelated prefix");
    expect(parsedBody.text).not.toContain("trailing secret");
  });

  it("persists autoCapture setting updates", async () => {
    installMockChrome();
    const disabled = await handleRuntimeMessage({
      type: "UPDATE_SETTINGS",
      patch: { autoCapture: false },
    });
    expect(disabled.ok).toBe(true);
    if (disabled.ok) {
      expect((disabled.data as ExtensionState).settings.autoCapture).toBe(false);
    }

    const reloaded = await handleRuntimeMessage({ type: "GET_STATE" });
    expect(reloaded.ok).toBe(true);
    if (reloaded.ok) {
      expect((reloaded.data as ExtensionState).settings.autoCapture).toBe(false);
    }
  });

  it("records a give-up score, updates daily badge cache, notifies tabs, and clears auth on 401", async () => {
    const mock = installMockChrome();
    const today = "2026-12-22";
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-12-22T12:00:00Z"));
    try {
      // Signed out -> rejected
      const signedOutRes = await handleRuntimeMessage({
        type: "GIVE_UP_SCORE",
        gameSlug: "wordle",
        puzzleDate: today,
      });
      expect(signedOutRes.ok).toBe(false);

      await handleRuntimeMessage({
        type: "SYNC_FROM_WEB_SESSION",
        token: "tok",
        user: { id: "u1", name: "Alice" },
      });
      await saveCachedDailySnapshot({
        date: today,
        trackedSlugs: ["wordle", "globle"],
        completedSlugs: [],
        fetchedAt: Date.now(),
      });
      await syncBadgeFromCache();
      expect(mock.getBadgeText()).toBe("2");

      let sentUrl = "";
      let sentBody = "";
      vi.spyOn(globalThis, "fetch").mockImplementationOnce(async (url, init) => {
        sentUrl = String(url);
        sentBody = String(init?.body ?? "");
        return new Response(
          JSON.stringify({
            score: {
              id: "g1",
              gameSlug: "globle",
              puzzleNumber: 1200,
              puzzleDate: today,
              score: 0,
              maxScore: 20,
              won: false,
              gaveUp: true,
              notation: "DNF",
              notationVersion: 1,
              source: "giveup",
            },
          }),
          { status: 201, headers: { "Content-Type": "application/json" } },
        );
      });

      const okRes = await handleRuntimeMessage({
        type: "GIVE_UP_SCORE",
        gameSlug: "globle",
        puzzleDate: today,
      });
      expect(okRes.ok).toBe(true);
      expect(sentUrl).toBe("https://api.compdle.com/v1/scores/give-up");
      expect(JSON.parse(sentBody)).toEqual({
        gameSlug: "globle",
        puzzleDate: today,
      });
      expect(mock.getBadgeText()).toBe("1");
      expect(mock.sentTabMessages).toContainEqual({
        tabId: 42,
        message: {
          type: "EXT_SCORE_SUBMITTED",
          gameSlugs: ["globle"],
          count: 1,
        },
      });

      // 401 clears auth and notifies tabs
      vi.spyOn(globalThis, "fetch").mockImplementationOnce(
        async () =>
          new Response(JSON.stringify({ error: "Expired" }), {
            status: 401,
            headers: { "Content-Type": "application/json" },
          }),
      );
      const unauthRes = await handleRuntimeMessage({
        type: "GIVE_UP_SCORE",
        gameSlug: "wordle",
        puzzleDate: today,
      });
      expect(unauthRes.ok).toBe(false);
      const afterState = await handleRuntimeMessage({ type: "GET_STATE" });
      expect(afterState.ok).toBe(true);
      if (afterState.ok) {
        expect((afterState.data as ExtensionState).auth).toBeNull();
      }
      expect(mock.sentTabMessages).toContainEqual({
        tabId: 42,
        message: {
          type: "EXT_SESSION_STATE",
          connected: false,
          user: null,
        },
      });
    } finally {
      vi.useRealTimers();
    }
  });

  it("does not lock in a fallback theme when updating another setting before theme is set", async () => {
    const mock = installMockChrome();
    await handleRuntimeMessage({
      type: "UPDATE_SETTINGS",
      patch: { autoSubmit: false },
    });
    const raw = mock.store.get("compdle_extension_state") as {
      settings?: { autoSubmit?: boolean; theme?: string };
    };
    expect(raw?.settings?.autoSubmit).toBe(false);
    expect(raw?.settings?.theme).toBeUndefined();

    // Once theme is explicitly patched, it persists
    await handleRuntimeMessage({
      type: "UPDATE_SETTINGS",
      patch: { theme: "evening" },
    });
    const afterTheme = mock.store.get("compdle_extension_state") as {
      settings?: { autoSubmit?: boolean; theme?: string };
    };
    expect(afterTheme?.settings?.theme).toBe("evening");
  });

  it("records web data changes and updates badge snapshot when WEB_DATA_CHANGED arrives", async () => {
    const mock = installMockChrome();
    const today = new Date();
    const localToday = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;

    await handleRuntimeMessage({
      type: "SYNC_FROM_WEB_SESSION",
      token: "tok",
      user: { id: "u1", name: "Alice" },
    });

    vi.spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            serverTime: new Date().toISOString(),
            userRevision: 2,
            scopes: { scores: 1, games: 1, groups: 0, presets: 0, profile: 0 },
            groupRevisions: {},
          }),
          { status: 200, headers: { "Content-Type": "application/json" } },
        ),
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ groups: [] }), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        }),
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({ gameSlugs: ["wordle", "connections"] }),
          { status: 200, headers: { "Content-Type": "application/json" } },
        ),
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            scores: [{ gameSlug: "wordle", puzzleDate: localToday }],
          }),
          { status: 200, headers: { "Content-Type": "application/json" } },
        ),
      );

    const res = await handleRuntimeMessage({
      type: "WEB_DATA_CHANGED",
      scopes: ["scores"],
      date: localToday,
      gameSlugs: ["wordle"],
    });
    expect(res.ok).toBe(true);

    const change = mock.store.get("compdle_extension_last_web_change") as {
      scopes: string[];
      gameSlugs?: string[];
      at: number;
    };
    expect(change.scopes).toEqual(["scores"]);
    expect(change.gameSlugs).toEqual(["wordle"]);
    expect(typeof change.at).toBe("number");
    expect(mock.getBadgeText()).toBe("1");
  });

  it("returns redacted connection status without auth token and enforces sender authorization", async () => {
    installMockChrome();
    (
      globalThis as unknown as {
        chrome: {
          runtime?: { id: string; getURL: (path: string) => string };
        };
      }
    ).chrome.runtime = {
      id: "compdle-ext-id",
      getURL: (path: string) => `chrome-extension://compdle-ext-id/${path}`,
    };

    await handleRuntimeMessage({
      type: "SYNC_FROM_WEB_SESSION",
      token: "secret-bearer-token",
      user: { id: "u1", name: "Alice", email: "alice@example.com" },
    });

    // Compdle web bridge can query connection status without receiving the raw token
    const webSender = {
      id: "compdle-ext-id",
      tab: { id: 1, url: "https://compdle.com/daily" },
    };
    const statusRes = await handleRuntimeMessage(
      { type: "GET_CONNECTION_STATUS" },
      webSender,
    );
    expect(statusRes.ok).toBe(true);
    if (statusRes.ok) {
      const status = statusRes.data as ConnectionStatusResponse;
      expect(status).toEqual({
        connected: true,
        user: { id: "u1", name: "Alice", email: "alice@example.com" },
      });
      expect("token" in status).toBe(false);
    }

    // Compdle web bridge cannot call GET_STATE (which includes auth.token) or toggle autoCapture
    const webGetState = await handleRuntimeMessage(
      { type: "GET_STATE" },
      webSender,
    );
    expect(webGetState.ok).toBe(false);
    expect(
      isAuthorizedSender(
        { type: "UPDATE_SETTINGS", patch: { autoCapture: false } },
        webSender,
      ),
    ).toBe(false);
    expect(
      isAuthorizedSender(
        { type: "UPDATE_SETTINGS", patch: { theme: "evening" } },
        webSender,
      ),
    ).toBe(true);

    // Third-party game tab can only send CAPTURED_SHARE_TEXT and SUBMIT_TEXT
    const gameSender = {
      id: "compdle-ext-id",
      tab: { id: 2, url: "https://www.nytimes.com/games/wordle/index.html" },
    };
    expect(
      isAuthorizedSender(
        { type: "CAPTURED_SHARE_TEXT", text: WORDLE_SHARE },
        gameSender,
      ),
    ).toBe(true);
    expect(
      isAuthorizedSender(
        { type: "SUBMIT_TEXT", text: WORDLE_SHARE },
        gameSender,
      ),
    ).toBe(true);
    expect(isAuthorizedSender({ type: "GET_STATE" }, gameSender)).toBe(false);
    expect(
      isAuthorizedSender({ type: "GET_CONNECTION_STATUS" }, gameSender),
    ).toBe(false);
    expect(isAuthorizedSender({ type: "SIGN_OUT" }, gameSender)).toBe(false);

    // Different extension ID is always rejected
    expect(
      isAuthorizedSender(
        { type: "GET_STATE" },
        { id: "rogue-ext-id", url: "chrome-extension://rogue-ext-id/popup.html" },
      ),
    ).toBe(false);

    // Popup sender is allowed full access
    expect(
      isAuthorizedSender(
        { type: "GET_STATE" },
        {
          id: "compdle-ext-id",
          url: "chrome-extension://compdle-ext-id/popup.html",
        },
      ),
    ).toBe(true);
  });
});
