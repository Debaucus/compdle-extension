import {
  decodeScoreNotation,
  formatUnlockCountdown,
  GAMES,
  getGame,
  getGameUnlockRemainingMs,
  getPuzzleNumberForDate,
  parseMultipleShareTexts,
} from "@compdle/games";
import {
  BRAND_TILE_COLORS,
  SUPPORTED_LOCALES,
  formatDisplayDate,
  getLocaleDir,
  localizeWebUrl,
  segmentedOptionClass,
  segmentedTrackClass,
} from "@compdle/shared";
import {
  Check,
  CheckCircle2,
  ClipboardPaste,
  Clock,
  ExternalLink,
  Lock,
  LogIn,
  LogOut,
  Moon,
  RefreshCw,
  Send,
  Settings,
  Sparkles,
  Sun,
  Trash2,
  UsersRound,
  X,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  fetchDashboardSnapshot,
  verifyBearerSession,
  type DashboardSnapshot,
  type SubmittedScoreRecord,
} from "../shared/api.js";
import {
  detectExtensionBrowserLocale,
  getLocaleLabel,
  resolveExtensionLocale,
  translateExt,
  type ExtTranslationKey,
} from "../shared/i18n.js";
import {
  getLocalDateString,
  type CaptureOutcome,
  type RuntimeRequest,
  type RuntimeResponse,
} from "../shared/messages.js";
import {
  LAST_WEB_CHANGE_STORAGE_KEY,
  STORAGE_KEY,
} from "../shared/storage.js";
import {
  COMPDLE_API_URL,
  COMPDLE_WEB_URL,
  DEFAULT_STATE,
  detectDefaultExtensionTheme,
  type ExtensionLanguage,
  type ExtensionState,
} from "../shared/types.js";

async function sendRuntime<T>(
  message: RuntimeRequest,
  fallbackError = "Extension communication failed",
): Promise<T> {
  const res = await chrome.runtime.sendMessage<RuntimeResponse<T>>(message);
  if (!res || !res.ok) {
    throw new Error(res?.error || fallbackError);
  }
  return res.data;
}

function LogoMark({ size = 26 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      aria-hidden="true"
      className="shrink-0"
    >
      <rect x="4" y="4" width="26" height="26" rx="6.5" fill={BRAND_TILE_COLORS[0]} />
      <rect x="34" y="4" width="26" height="26" rx="6.5" fill={BRAND_TILE_COLORS[1]} />
      <rect x="4" y="34" width="26" height="26" rx="6.5" fill={BRAND_TILE_COLORS[2]} />
      <rect x="34" y="34" width="26" height="26" rx="6.5" fill={BRAND_TILE_COLORS[3]} />
    </svg>
  );
}

function GameBadge({
  icon,
  accent,
  size = 30,
}: {
  icon: string;
  accent: string;
  size?: number;
}) {
  return (
    <span
      aria-hidden="true"
      className="inline-grid shrink-0 place-items-center leading-none"
      style={{
        width: size,
        height: size,
        fontSize: size * 0.5,
        background: `color-mix(in oklab, ${accent} 30%, var(--c-surface))`,
        border: `var(--bw) solid color-mix(in oklab, ${accent} 75%, transparent)`,
        borderRadius: "calc(var(--r-ctl) - 3px)",
      }}
    >
      {icon}
    </span>
  );
}

function Skeleton({ className = "" }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={`animate-pulse rounded-lg bg-ink/[0.09] motion-reduce:animate-none ${className}`}
    />
  );
}

function ChecklistRowsSkeleton({ count = 4 }: { count?: number }) {
  return (
    <div aria-hidden="true">
      <ul className="divide-y divide-rule">
        {Array.from({ length: count }, (_, i) => (
          <li
            key={i}
            className="flex items-center justify-between gap-2 px-3 py-2"
          >
            <div className="flex min-w-0 flex-1 items-center gap-2">
              <Skeleton className="h-7 w-7 shrink-0" />
              <div className="flex h-4 min-w-0 flex-1 items-center">
                <Skeleton className="h-3.5 w-28 max-w-full" />
              </div>
            </div>
            <div className="flex shrink-0 items-center gap-1">
              <Skeleton className="h-8 w-14 rounded-ctl" />
              <Skeleton className="h-8 w-14 rounded-ctl" />
            </div>
          </li>
        ))}
      </ul>
      <div className="border-t border-rule bg-sunken/60 px-3 py-1.5">
        <div className="flex h-4 items-center">
          <Skeleton className="h-3 w-40 max-w-full" />
        </div>
      </div>
    </div>
  );
}

function PopupPipsCounterSkeleton() {
  return (
    <div aria-hidden="true" className="flex shrink-0 flex-col items-end gap-1">
      <div className="flex gap-1">
        {[0, 1, 2, 3].map((i) => (
          <Skeleton key={i} className="h-2 w-2 rounded-full" />
        ))}
      </div>
      <Skeleton className="h-5 w-10 rounded-full" />
    </div>
  );
}

function PopupBootSkeleton() {
  return (
    <div className="space-y-3" role="status" aria-busy="true" aria-label="Loading">
      <section className="card flex items-center justify-between gap-2 p-3">
        <div className="min-w-0 flex-1">
          <div className="flex h-5 items-center">
            <Skeleton className="h-3.5 w-24" />
          </div>
          <div className="flex h-4 items-center">
            <Skeleton className="h-2.5 w-32 max-w-full" />
          </div>
        </div>
        <Skeleton className="h-8 w-16 shrink-0 rounded-ctl" />
      </section>

      <section className="card overflow-hidden">
        <div className="flex items-center justify-between gap-2 border-b border-rule bg-sunken px-3 py-2">
          <div className="min-w-0">
            <div className="flex h-4 items-center">
              <Skeleton className="h-3.5 w-28" />
            </div>
            <div className="flex h-4 items-center">
              <Skeleton className="h-3 w-20" />
            </div>
          </div>
          <PopupPipsCounterSkeleton />
        </div>
        <ChecklistRowsSkeleton count={4} />
      </section>

      <section aria-hidden="true" className="card-flat p-3">
        <div className="flex h-4 items-center justify-between">
          <Skeleton className="h-3.5 w-36 max-w-full" />
          <Skeleton className="h-3.5 w-10" />
        </div>
      </section>
    </div>
  );
}

function isGiveUpScore(score: SubmittedScoreRecord): boolean {
  return Boolean(
    score.gaveUp || score.notation === "DNF" || score.source === "giveup",
  );
}

export function Popup() {
  const [state, setState] = useState<ExtensionState>(() => ({
    ...DEFAULT_STATE,
    settings: {
      ...DEFAULT_STATE.settings,
      theme: detectDefaultExtensionTheme(),
    },
  }));
  const [loading, setLoading] = useState(true);
  const [showSettings, setShowSettings] = useState(false);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [signingIn, setSigningIn] = useState(false);
  const [syncingBrowser, setSyncingBrowser] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const [dashboard, setDashboard] = useState<DashboardSnapshot | null>(null);
  const [loadingDash, setLoadingDash] = useState(false);

  const [pasteOpen, setPasteOpen] = useState(false);
  const [pasteText, setPasteText] = useState("");
  const [submittingPaste, setSubmittingPaste] = useState(false);
  const [submittingPending, setSubmittingPending] = useState(false);
  const [giveUpTarget, setGiveUpTarget] = useState<{
    slug: string;
    name: string;
    icon: string;
    accentColor: string;
    puzzleNumber: number;
  } | null>(null);
  const [submittingGiveUp, setSubmittingGiveUp] = useState(false);
  const [giveUpError, setGiveUpError] = useState<string | null>(null);
  const giveUpDialogRef = useRef<HTMLDialogElement>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [nowMs, setNowMs] = useState(() => Date.now());
  const localToday = getLocalDateString(new Date(nowMs));

  const detectedLocale = useMemo(() => detectExtensionBrowserLocale(), []);
  const resolvedLocale = resolveExtensionLocale(state.settings.language);
  const t = useCallback(
    (key: ExtTranslationKey, vars?: Record<string, string | number>) =>
      translateExt(resolvedLocale, key, vars),
    [resolvedLocale],
  );

  useEffect(() => {
    const id = setInterval(() => setNowMs(Date.now()), 30_000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", state.settings.theme);
  }, [state.settings.theme]);

  useEffect(() => {
    document.documentElement.lang = resolvedLocale;
    document.documentElement.dir = getLocaleDir(resolvedLocale);
  }, [resolvedLocale]);

  const refreshState = useCallback(async () => {
    const next = await sendRuntime<ExtensionState>({ type: "GET_STATE" });
    setState(next);
    return next;
  }, []);

  const loadDashboard = useCallback(
    async (currentState: ExtensionState) => {
      if (!currentState.auth) {
        setDashboard(null);
        return;
      }
      setLoadingDash(true);
      try {
        const verified = await verifyBearerSession(
          COMPDLE_API_URL,
          currentState.auth.token,
        );
        if (!verified) {
          const signedOut = await sendRuntime<ExtensionState>({
            type: "SIGN_OUT",
          });
          setState(signedOut);
          setDashboard(null);
          return;
        }
        const snap = await fetchDashboardSnapshot(
          COMPDLE_API_URL,
          currentState.auth.token,
          localToday,
          Boolean(verified.isGuest),
        );
        setDashboard(snap);
        const trackedSet = new Set<string>(snap.personalGames);
        for (const g of snap.groups) {
          for (const slug of g.gameSlugs) trackedSet.add(slug);
        }
        const completedSlugs = Array.from(
          new Set(snap.todayScores.map((s) => s.gameSlug)),
        );
        void sendRuntime({
          type: "SYNC_DAILY_SNAPSHOT",
          date: localToday,
          trackedSlugs: Array.from(trackedSet),
          completedSlugs,
        }).catch(() => {});
      } catch {
        // Keep last snapshot if offline
      } finally {
        setLoadingDash(false);
      }
    },
    [localToday],
  );

  useEffect(() => {
    let active = true;
    void (async () => {
      try {
        const raw = await chrome.storage.local.get<{
          [STORAGE_KEY]?: Partial<ExtensionState>;
        }>(STORAGE_KEY);
        const hasExplicitTheme = raw[STORAGE_KEY]?.settings?.theme !== undefined;
        let current = await refreshState();
        if (!hasExplicitTheme) {
          const detectedTheme = detectDefaultExtensionTheme();
          current = await sendRuntime<ExtensionState>(
            { type: "UPDATE_SETTINGS", patch: { theme: detectedTheme } },
            t("error.commFailed"),
          );
          if (active) setState(current);
        }
        if (active) await loadDashboard(current);
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [refreshState, loadDashboard, t]);

  // Keep popup live if background storage changes (e.g. web tab synced token or score update)
  useEffect(() => {
    let debounceTimer: number | null = null;
    function onStorageChange(
      changes: Record<string, unknown>,
      areaName: string,
    ) {
      if (areaName !== "local") return;
      const relevant =
        STORAGE_KEY in changes || LAST_WEB_CHANGE_STORAGE_KEY in changes;
      if (!relevant) return;
      if (debounceTimer !== null) window.clearTimeout(debounceTimer);
      debounceTimer = window.setTimeout(() => {
        debounceTimer = null;
        void refreshState().then((s) => {
          if (s.auth) void loadDashboard(s);
        });
      }, 150);
    }
    chrome.storage.onChanged.addListener(onStorageChange);
    return () => {
      if (debounceTimer !== null) window.clearTimeout(debounceTimer);
      chrome.storage.onChanged.removeListener(onStorageChange);
    };
  }, [refreshState, loadDashboard]);

  // Reload dashboard when local date flips while the popup stays open
  const lastPopupDateRef = useRef(localToday);
  useEffect(() => {
    if (lastPopupDateRef.current !== localToday) {
      lastPopupDateRef.current = localToday;
      if (state.auth) {
        void loadDashboard(state);
      }
    }
  }, [localToday, state, loadDashboard]);

  // Native modal dialog lifecycle for Give Up confirmation
  useEffect(() => {
    const dialog = giveUpDialogRef.current;
    if (!dialog) return;
    if (giveUpTarget && !dialog.open) {
      dialog.showModal();
    } else if (!giveUpTarget && dialog.open) {
      dialog.close();
    }
  }, [giveUpTarget]);

  useEffect(() => {
    const dialog = giveUpDialogRef.current;
    if (!dialog || !giveUpTarget) return;

    const handleClose = () => {
      dialog.returnValue = "";
      if (!submittingGiveUp) {
        setGiveUpTarget(null);
        setGiveUpError(null);
      }
    };
    const handleCancel = (e: Event) => {
      if (submittingGiveUp) {
        e.preventDefault();
      }
    };
    dialog.addEventListener("close", handleClose);
    dialog.addEventListener("cancel", handleCancel);

    if (!("closedBy" in HTMLDialogElement.prototype)) {
      const outside = (e: PointerEvent) => {
        const r = dialog.getBoundingClientRect();
        return (
          e.clientX < r.left ||
          e.clientX > r.right ||
          e.clientY < r.top ||
          e.clientY > r.bottom
        );
      };
      let pressedOutside = false;
      const onPointerDown = (e: PointerEvent) => {
        pressedOutside = outside(e);
      };
      const onPointerUp = (e: PointerEvent) => {
        if (!submittingGiveUp && pressedOutside && outside(e)) {
          dialog.close();
        }
      };
      dialog.addEventListener("pointerdown", onPointerDown);
      dialog.addEventListener("pointerup", onPointerUp);
      return () => {
        dialog.removeEventListener("close", handleClose);
        dialog.removeEventListener("cancel", handleCancel);
        dialog.removeEventListener("pointerdown", onPointerDown);
        dialog.removeEventListener("pointerup", onPointerUp);
      };
    }

    return () => {
      dialog.removeEventListener("close", handleClose);
      dialog.removeEventListener("cancel", handleCancel);
    };
  }, [giveUpTarget, submittingGiveUp]);

  const checklistGames = useMemo(() => {
    if (!dashboard) return [];
    const groupSlugs = new Set<string>();
    for (const g of dashboard.groups) {
      for (const slug of g.gameSlugs) groupSlugs.add(slug);
    }
    const scoreMap = new Map(dashboard.todayScores.map((s) => [s.gameSlug, s]));
    const tracked = new Set<string>([
      ...dashboard.personalGames,
      ...groupSlugs,
      ...scoreMap.keys(),
    ]);
    const ordered: string[] = [];
    for (const game of GAMES) {
      if (tracked.has(game.slug)) ordered.push(game.slug);
    }
    for (const slug of tracked) {
      if (!ordered.includes(slug)) ordered.push(slug);
    }
    const items = ordered.map((slug) => {
      const game = getGame(slug);
      const score = scoreMap.get(slug) ?? null;
      const unlockRemainingMs =
        !score && game
          ? getGameUnlockRemainingMs(game.resetUtcHour, localToday, nowMs)
          : 0;
      return {
        slug,
        game,
        score,
        isGroup: groupSlugs.has(slug),
        unlockRemainingMs,
      };
    });
    return items.sort((a, b) => {
      const rank = (item: (typeof items)[number]) => {
        if (item.score) return 2;
        if (item.unlockRemainingMs > 0) return 1;
        return 0;
      };
      return rank(a) - rank(b);
    });
  }, [dashboard, localToday, nowMs]);

  const groupChecklist = useMemo(
    () => checklistGames.filter((item) => item.isGroup),
    [checklistGames],
  );
  const personalChecklist = useMemo(
    () => checklistGames.filter((item) => !item.isGroup),
    [checklistGames],
  );
  const showChecklistSections =
    groupChecklist.length > 0 && personalChecklist.length > 0;

  const parsedPasteItems = useMemo(() => {
    if (!pasteText.trim()) return [];
    return parseMultipleShareTexts(pasteText);
  }, [pasteText]);

  async function handleEmailSignIn(e: React.FormEvent) {
    e.preventDefault();
    setSigningIn(true);
    setAuthError(null);
    try {
      const next = await sendRuntime<ExtensionState>(
        {
          type: "SIGN_IN_EMAIL",
          email,
          password,
        },
        t("error.commFailed"),
      );
      setState(next);
      setPassword("");
      await loadDashboard(next);
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : t("error.signInFailed"));
    } finally {
      setSigningIn(false);
    }
  }

  async function handleSyncFromCompdle() {
    setSyncingBrowser(true);
    setAuthError(null);
    try {
      const next = await sendRuntime<ExtensionState>(
        {
          type: "TRY_SYNC_FROM_BROWSER",
        },
        t("error.commFailed"),
      );
      setState(next);
      if (next.auth) {
        await loadDashboard(next);
      } else {
        await chrome.tabs.create({
          url: localizeWebUrl(
            COMPDLE_WEB_URL,
            "/login?source=extension",
            resolvedLocale,
          ),
        });
      }
    } catch (err) {
      setAuthError(
        err instanceof Error ? err.message : t("error.connectFailed"),
      );
    } finally {
      setSyncingBrowser(false);
    }
  }

  async function handleSignOut() {
    const next = await sendRuntime<ExtensionState>(
      { type: "SIGN_OUT" },
      t("error.commFailed"),
    );
    setState(next);
    setDashboard(null);
    setStatusMsg(null);
    setErrorMsg(null);
  }

  async function handleSettingPatch(
    patch: Partial<ExtensionState["settings"]>,
  ) {
    const next = await sendRuntime<ExtensionState>(
      {
        type: "UPDATE_SETTINGS",
        patch,
      },
      t("error.commFailed"),
    );
    setState(next);
  }

  async function handleSubmitAllPending() {
    setSubmittingPending(true);
    setErrorMsg(null);
    setStatusMsg(null);
    try {
      const next = await sendRuntime<ExtensionState>(
        {
          type: "SUBMIT_ALL_PENDING",
        },
        t("error.commFailed"),
      );
      setState(next);
      setStatusMsg(t("status.submittedPending"));
      await loadDashboard(next);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : t("error.submitPendingFailed"),
      );
    } finally {
      setSubmittingPending(false);
    }
  }

  async function handleDismissPending(id: string) {
    const next = await sendRuntime<ExtensionState>(
      {
        type: "DISMISS_PENDING",
        id,
      },
      t("error.commFailed"),
    );
    setState(next);
  }

  async function handleSubmitPaste() {
    if (parsedPasteItems.length === 0) return;
    setSubmittingPaste(true);
    setErrorMsg(null);
    setStatusMsg(null);
    try {
      const outcome = await sendRuntime<CaptureOutcome>(
        {
          type: "SUBMIT_TEXT",
          text: pasteText,
        },
        t("error.commFailed"),
      );
      if (outcome.status === "submitted") {
        setPasteText("");
        setPasteOpen(false);
        const firstGameName = outcome.submissions[0]?.gameSlug
          ? getGame(outcome.submissions[0].gameSlug)?.name ??
            outcome.submissions[0].gameSlug
          : "score";
        setStatusMsg(
          outcome.submissions.length > 1
            ? t("status.loggedMulti", { count: outcome.submissions.length })
            : t("status.loggedSingle", { game: firstGameName }),
        );
        const fresh = await refreshState();
        await loadDashboard(fresh);
      } else if (outcome.status === "error") {
        setErrorMsg(outcome.message);
      } else if (outcome.status === "needs_login") {
        setErrorMsg(t("error.signInFirst"));
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : t("error.submitFailed"));
    } finally {
      setSubmittingPaste(false);
    }
  }

  async function handleConfirmGiveUp() {
    if (!giveUpTarget || submittingGiveUp) return;
    setSubmittingGiveUp(true);
    setGiveUpError(null);
    setErrorMsg(null);
    setStatusMsg(null);
    try {
      await sendRuntime<{ score: SubmittedScoreRecord }>(
        {
          type: "GIVE_UP_SCORE",
          gameSlug: giveUpTarget.slug,
          puzzleDate: localToday,
        },
        t("error.giveUpFailed"),
      );
      const name = giveUpTarget.name;
      setGiveUpTarget(null);
      setStatusMsg(t("giveUp.success", { game: name }));
      const fresh = await refreshState();
      await loadDashboard(fresh);
    } catch (err) {
      const message =
        err instanceof Error ? err.message : t("error.giveUpFailed");
      setGiveUpError(message);
      const fresh = await refreshState();
      if (!fresh.auth) {
        setGiveUpTarget(null);
        setDashboard(null);
        setErrorMsg(message);
      }
    } finally {
      setSubmittingGiveUp(false);
    }
  }

  function openTab(url: string) {
    void chrome.tabs.create({ url });
  }

  const doneCount = checklistGames.filter((g) => g.score !== null).length;
  const allDone =
    checklistGames.length > 0 && doneCount === checklistGames.length;

  return (
    <div className="space-y-3 p-3.5">
      {/* Header */}
      <header className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={() =>
            openTab(localizeWebUrl(COMPDLE_WEB_URL, "/daily", resolvedLocale))
          }
          className="flex items-center gap-2 text-start"
          title={t("header.openCompdleTitle")}
        >
          <LogoMark size={26} />
          <span className="font-display-h text-lg text-ink">Compdle</span>
        </button>

        <div className="flex items-center gap-1">
          {state.auth && (
            <button
              type="button"
              onClick={() => void loadDashboard(state)}
              title={t("header.refresh")}
              aria-label={t("header.refresh")}
              className="btn btn-ghost btn-sm px-2"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${loadingDash ? "animate-spin" : ""}`}
              />
            </button>
          )}
          <button
            type="button"
            onClick={() => setShowSettings((v) => !v)}
            aria-expanded={showSettings}
            title={t("header.settings")}
            aria-label={t("header.settings")}
            className={`btn btn-ghost btn-sm px-2 ${showSettings ? "text-brand" : ""}`}
          >
            <Settings className="h-4 w-4" />
          </button>
        </div>
      </header>

      {/* Settings Drawer */}
      {showSettings && (
        <section className="card-flat overflow-hidden text-xs">
          <div className="flex items-center justify-between border-b border-rule bg-sunken px-3 py-2">
            <span className="font-display-h text-sm text-ink">
              {t("settings.title")}
            </span>
            <button
              type="button"
              onClick={() => setShowSettings(false)}
              className="btn btn-ghost btn-sm min-h-6 px-1.5"
              aria-label={t("settings.close")}
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="space-y-3 p-3">

          <label className="flex cursor-pointer items-center justify-between gap-2">
            <div>
              <p className="font-semibold text-ink">
                {t("settings.autoCaptureTitle")}
              </p>
              <p className="text-dim">{t("settings.autoCaptureDesc")}</p>
            </div>
            <input
              type="checkbox"
              checked={state.settings.autoCapture}
              onChange={(e) =>
                void handleSettingPatch({ autoCapture: e.target.checked })
              }
              className="h-4 w-4 accent-[var(--c-brand)]"
            />
          </label>

          <label
            className={`flex items-center justify-between gap-2 ${
              state.settings.autoCapture
                ? "cursor-pointer"
                : "cursor-not-allowed opacity-50"
            }`}
          >
            <div>
              <p className="font-semibold text-ink">
                {t("settings.autoSubmitTitle")}
              </p>
              <p className="text-dim">{t("settings.autoSubmitDesc")}</p>
            </div>
            <input
              type="checkbox"
              disabled={!state.settings.autoCapture}
              checked={state.settings.autoSubmit}
              onChange={(e) =>
                void handleSettingPatch({ autoSubmit: e.target.checked })
              }
              className="h-4 w-4 accent-[var(--c-brand)]"
            />
          </label>

          <label
            className={`flex items-center justify-between gap-2 ${
              state.settings.autoCapture
                ? "cursor-pointer"
                : "cursor-not-allowed opacity-50"
            }`}
          >
            <div>
              <p className="font-semibold text-ink">
                {t("settings.inPageToastTitle")}
              </p>
              <p className="text-dim">{t("settings.inPageToastDesc")}</p>
            </div>
            <input
              type="checkbox"
              disabled={!state.settings.autoCapture}
              checked={state.settings.showInPageToast}
              onChange={(e) =>
                void handleSettingPatch({ showInPageToast: e.target.checked })
              }
              className="h-4 w-4 accent-[var(--c-brand)]"
            />
          </label>

          <label className="flex cursor-pointer items-center justify-between gap-2">
            <div>
              <p className="font-semibold text-ink">
                {t("settings.badgeTitle")}
              </p>
              <p className="text-dim">{t("settings.badgeDesc")}</p>
            </div>
            <input
              type="checkbox"
              checked={state.settings.showRemainingBadge}
              onChange={(e) =>
                void handleSettingPatch({ showRemainingBadge: e.target.checked })
              }
              className="h-4 w-4 accent-[var(--c-brand)]"
            />
          </label>

          <div className="flex items-center justify-between gap-2 border-t border-rule pt-2.5">
            <span className="font-semibold text-ink">{t("settings.theme")}</span>
            <div
              role="group"
              aria-label={t("settings.theme")}
              className={segmentedTrackClass}
            >
              {(
                [
                  {
                    id: "morning",
                    label: t("settings.themeMorning"),
                    Icon: Sun,
                  },
                  {
                    id: "evening",
                    label: t("settings.themeEvening"),
                    Icon: Moon,
                  },
                ] as const
              ).map(({ id, label, Icon }) => {
                const active = state.settings.theme === id;
                return (
                  <button
                    key={id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => void handleSettingPatch({ theme: id })}
                    className={segmentedOptionClass(active)}
                  >
                    <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex items-center justify-between gap-2 border-t border-rule pt-2.5">
            <label htmlFor="ext-language" className="font-semibold text-ink">
              {t("settings.language")}
            </label>
            <select
              id="ext-language"
              value={state.settings.language}
              onChange={(e) =>
                void handleSettingPatch({
                  language: e.target.value as ExtensionLanguage,
                })
              }
              className="field min-h-8 w-auto max-w-48 px-2 py-1 text-xs"
            >
              <option value="auto">
                {t("settings.languageAuto", {
                  language: getLocaleLabel(detectedLocale),
                })}
              </option>
              {SUPPORTED_LOCALES.map((loc) => (
                <option key={loc.code} value={loc.code}>
                  {loc.label}
                </option>
              ))}
            </select>
          </div>

          {state.auth && (
            <>
              <div className="flex items-center justify-between gap-2 border-t border-rule pt-2.5">
                <div className="min-w-0">
                  <p className="font-semibold text-ink">
                    {t("settings.manageGamesTitle")}
                  </p>
                  <p className="text-dim">{t("settings.manageGamesDesc")}</p>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    openTab(
                      localizeWebUrl(COMPDLE_WEB_URL, "/daily", resolvedLocale),
                    )
                  }
                  className="btn btn-secondary btn-sm shrink-0"
                >
                  {t("account.dailyBtn")}
                  <ExternalLink className="h-3 w-3" aria-hidden="true" />
                </button>
              </div>

              <div className="border-t border-rule pt-2.5">
                <button
                  type="button"
                  onClick={() => {
                    setShowSettings(false);
                    void handleSignOut();
                  }}
                  className="btn btn-danger btn-sm btn-block"
                >
                  <LogOut className="flip-rtl h-3.5 w-3.5" aria-hidden="true" />
                  {t("account.signOut")}
                </button>
              </div>
            </>
          )}
          </div>
        </section>
      )}

      {errorMsg && (
        <div role="alert" className="alert alert-bad">
          <span>{errorMsg}</span>
        </div>
      )}

      {statusMsg && (
        <div role="status" aria-live="polite" className="alert alert-good">
          <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{statusMsg}</span>
        </div>
      )}

      {/* Pending queued scores */}
      {state.pendingScores.length > 0 && (
        <section className="card-flat space-y-2 p-3">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-bold text-ink">
              {t("pending.title", { count: state.pendingScores.length })}
            </span>
            {state.auth && (
              <button
                type="button"
                disabled={submittingPending}
                onClick={() => void handleSubmitAllPending()}
                className="btn btn-hit btn-sm"
              >
                <Send className="h-3 w-3" />
                {submittingPending ? t("pending.sending") : t("pending.submitAll")}
              </button>
            )}
          </div>
          <ul className="space-y-1.5">
            {state.pendingScores.map((item) => {
              const g = getGame(item.gameSlug);
              return (
                <li
                  key={item.id}
                  className="inset flex items-center justify-between gap-2 px-2.5 py-1.5 text-xs"
                >
                  <div className="flex min-w-0 items-center gap-2">
                    <GameBadge
                      icon={g?.icon ?? "🎯"}
                      accent={g?.accentColor ?? "#888"}
                      size={24}
                    />
                    <span className="truncate font-semibold text-ink">
                      {g?.name ?? item.gameSlug}{" "}
                      <span className="font-mono-num text-dim">
                        #{item.puzzleNumber}
                      </span>
                    </span>
                    <span className="badge badge-warn font-mono-num">
                      {item.summaryLabel}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => void handleDismissPending(item.id)}
                    aria-label={`${t("pending.dismiss")}: ${g?.name ?? item.gameSlug}`}
                    className="btn btn-ghost btn-sm min-h-6 px-1"
                  >
                    <Trash2 className="h-3 w-3" aria-hidden="true" />
                  </button>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      {loading ? (
        <PopupBootSkeleton />
      ) : !state.auth ? (
        /* Signed Out View */
        <section className="card space-y-3.5 p-4">
          <div>
            <h1 className="font-display-h text-xl text-ink">
              {t("auth.title")}
            </h1>
            <p className="mt-1 text-xs text-dim">{t("auth.subtitle")}</p>
          </div>

          {authError && (
            <div role="alert" className="alert alert-bad">
              {authError}
            </div>
          )}

          <button
            type="button"
            disabled={syncingBrowser}
            onClick={() => void handleSyncFromCompdle()}
            className="btn btn-secondary btn-block"
          >
            <Sparkles className="h-4 w-4 text-brand" />
            {syncingBrowser ? t("auth.checking") : t("auth.connectWeb")}
          </button>

          <div className="flex items-center gap-2">
            <div className="h-px flex-1 bg-rule" />
            <span className="text-[11px] text-faint">{t("auth.orEmail")}</span>
            <div className="h-px flex-1 bg-rule" />
          </div>

          <form onSubmit={(e) => void handleEmailSignIn(e)} className="space-y-2.5">
            <div>
              <label htmlFor="ext-email" className="label">
                {t("auth.emailLabel")}
              </label>
              <input
                id="ext-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="field"
              />
            </div>
            <div>
              <label htmlFor="ext-password" className="label">
                {t("auth.passwordLabel")}
              </label>
              <input
                id="ext-password"
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="field"
              />
            </div>
            <button
              type="submit"
              disabled={signingIn}
              className="btn btn-primary btn-block"
            >
              <LogIn className="flip-rtl h-4 w-4" />
              {signingIn ? t("auth.signingIn") : t("auth.login")}
            </button>
          </form>

          <p className="text-center text-xs text-dim">
            {t("auth.needAccount")}{" "}
            <button
              type="button"
              onClick={() =>
                openTab(localizeWebUrl(COMPDLE_WEB_URL, "/signup", resolvedLocale))
              }
              className="font-bold text-brand hover:underline"
            >
              {t("auth.signupLink")}
            </button>
          </p>
        </section>
      ) : (
        /* Signed In View */
        <div className="space-y-3">
          {/* Account Card */}
          <section className="card flex items-center justify-between gap-2 p-3">
            <div className="min-w-0">
              <p className="truncate text-sm font-bold text-ink">
                {state.auth.user.name}
              </p>
              <p className="text-[11px] text-good">
                {state.settings.autoSubmit
                  ? t("account.autoSubmitActive")
                  : t("account.manualConfirmMode")}
              </p>
            </div>
            <button
              type="button"
              onClick={() =>
                openTab(
                  localizeWebUrl(COMPDLE_WEB_URL, "/daily", resolvedLocale),
                )
              }
              className="btn btn-hit btn-sm shrink-0"
            >
              {t("account.dailyBtn")}
              <ExternalLink className="h-3 w-3" />
            </button>
          </section>

          {/* Today's Checklist Ledger */}
          <section
            className={`card overflow-hidden ${allDone ? "border-hit" : ""}`}
          >
            <div
              className={`flex items-center justify-between gap-2 border-b px-3 py-2 ${
                allDone
                  ? "border-hit/25 bg-hit/10"
                  : "border-rule bg-sunken"
              }`}
            >
              <div className="min-w-0">
                <h2 className="font-display-h text-sm text-ink">
                  {t("checklist.title")}
                </h2>
                <p className="font-mono-num text-[11px] font-semibold text-dim">
                  {formatDisplayDate(localToday, resolvedLocale)}
                </p>
              </div>
              {loadingDash && checklistGames.length === 0 ? (
                <PopupPipsCounterSkeleton />
              ) : checklistGames.length > 0 ? (
                <div className="flex shrink-0 flex-col items-end gap-1">
                  <div
                    className="flex max-w-[116px] flex-wrap justify-end gap-1"
                    aria-hidden="true"
                  >
                    {Array.from(
                      { length: checklistGames.length },
                      (_, i) => (
                        <span
                          key={i}
                          className={`pip ${i < doneCount ? "pip-done" : ""}`}
                        />
                      ),
                    )}
                  </div>
                  <span
                    className={`badge font-mono-num shrink-0 ${
                      allDone ? "badge-good" : ""
                    }`}
                  >
                    {doneCount}/{checklistGames.length}
                  </span>
                </div>
              ) : null}
            </div>

            {loadingDash && checklistGames.length === 0 ? (
              <div
                role="status"
                aria-busy="true"
                aria-label={t("checklist.loadingGames")}
              >
                <ChecklistRowsSkeleton count={4} />
              </div>
            ) : checklistGames.length === 0 ? (
              <p className="p-3 text-xs text-dim">{t("checklist.empty")}</p>
            ) : (
              <>
                <ul className="divide-y divide-rule">
                  {(
                    [
                      showChecklistSections
                        ? {
                            key: "group",
                            label: t("checklist.groupGames"),
                            items: groupChecklist,
                          }
                        : null,
                      showChecklistSections
                        ? {
                            key: "personal",
                            label: t("checklist.personalGames"),
                            items: personalChecklist,
                          }
                        : {
                            key: "all",
                            label: null,
                            items: checklistGames,
                          },
                    ] as const
                  )
                    .filter((section): section is NonNullable<typeof section> => section !== null)
                    .flatMap((section) => {
                      const rows = section.items.map(
                        ({ slug, game, score, unlockRemainingMs }) => {
                          const puzzleNum =
                            score?.puzzleNumber ??
                            getPuzzleNumberForDate(game?.epochDate, localToday);
                          const isLockedUntilReset = unlockRemainingMs > 0;
                          const unlockCountdown = isLockedUntilReset
                            ? formatUnlockCountdown(unlockRemainingMs)
                            : "";
                          const gaveUp = score ? isGiveUpScore(score) : false;
                          const summaryLabel = score
                            ? gaveUp
                              ? t("score.failed")
                              : decodeScoreNotation(
                                  score.gameSlug,
                                  score.notation,
                                  score.notationVersion,
                                )?.summaryLabel ?? `${score.score}/${score.maxScore}`
                            : null;
                          return (
                            <li
                              key={slug}
                              className={`flex items-center justify-between gap-2 px-3 py-2 ${
                                score
                                  ? gaveUp
                                    ? "bg-bad/[0.04]"
                                    : "bg-hit/[0.04]"
                                  : ""
                              }`}
                            >
                              <div
                                className={`flex min-w-0 items-center gap-2 ${
                                  isLockedUntilReset ? "opacity-65" : ""
                                }`}
                              >
                                <GameBadge
                                  icon={game?.icon ?? "🎯"}
                                  accent={game?.accentColor ?? "#888"}
                                  size={28}
                                />
                                <div className="min-w-0">
                                  <p className="truncate text-xs font-bold text-ink">
                                    {game?.name ?? slug}{" "}
                                    <span className="font-mono-num font-medium text-dim">
                                      #{puzzleNum}
                                    </span>
                                  </p>
                                </div>
                              </div>
                              {score ? (
                                <span
                                  className={`badge ${
                                    gaveUp ? "badge-bad" : "badge-good"
                                  } font-mono-num shrink-0`}
                                >
                                  {gaveUp ? (
                                    <X className="h-3 w-3" strokeWidth={3} aria-hidden="true" />
                                  ) : (
                                    <Check className="h-3 w-3" strokeWidth={3} aria-hidden="true" />
                                  )}
                                  {summaryLabel}
                                </span>
                              ) : isLockedUntilReset ? (
                                <span
                                  title={t("checklist.unlocksIn", {
                                    time: unlockCountdown,
                                  })}
                                  aria-label={t("checklist.unlocksIn", {
                                    time: unlockCountdown,
                                  })}
                                  className="badge font-mono-num shrink-0 gap-1"
                                >
                                  <Lock className="h-3 w-3" aria-hidden="true" />
                                  <Clock className="h-3 w-3" aria-hidden="true" />
                                  <span>{unlockCountdown}</span>
                                </span>
                              ) : (
                                <div className="flex shrink-0 items-center gap-1">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setGiveUpError(null);
                                      setGiveUpTarget({
                                        slug,
                                        name: game?.name ?? slug,
                                        icon: game?.icon ?? "🎯",
                                        accentColor: game?.accentColor ?? "#888",
                                        puzzleNumber: puzzleNum,
                                      });
                                    }}
                                    aria-label={t("checklist.giveUpGame", {
                                      game: game?.name ?? slug,
                                    })}
                                    className="btn btn-danger btn-sm shrink-0 px-2 text-[11px]"
                                  >
                                    {t("checklist.giveUp")}
                                  </button>
                                  {game?.url && (
                                    <button
                                      type="button"
                                      onClick={() => openTab(game.url)}
                                      aria-label={`${t("checklist.play")} ${game.name}`}
                                      className="btn btn-hit btn-sm shrink-0 px-2 text-[11px]"
                                    >
                                      {t("checklist.play")}
                                      <ExternalLink className="h-3 w-3" aria-hidden="true" />
                                    </button>
                                  )}
                                </div>
                              )}
                            </li>
                          );
                        },
                      );

                      if (!section.label) return rows;
                      return [
                        <li
                          key={`heading:${section.key}`}
                          role="presentation"
                          className="bg-sunken/80 px-3 py-1 text-[11px] font-semibold text-dim"
                        >
                          {section.label}
                        </li>,
                        ...rows,
                      ];
                    })}
                </ul>
                {doneCount === checklistGames.length ? (
                  <div className="flex items-center justify-between gap-2 border-t border-hit/30 bg-hit/10 px-3 py-2">
                    <span className="text-xs font-bold text-good">
                      {t("checklist.allDone", { count: doneCount })}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        openTab(
                          localizeWebUrl(
                            COMPDLE_WEB_URL,
                            "/groups",
                            resolvedLocale,
                          ),
                        )
                      }
                      className="btn btn-hit btn-sm shrink-0"
                    >
                      <UsersRound className="h-3 w-3" aria-hidden="true" />
                      {t("checklist.yourGroups")}
                    </button>
                  </div>
                ) : (
                  <div className="border-t border-rule bg-sunken/60 px-3 py-1.5 text-[11px] font-medium text-dim">
                    {t("checklist.finishMore", {
                      remaining: checklistGames.length - doneCount,
                    })}
                  </div>
                )}
              </>
            )}
          </section>

          {/* Manual Paste Fallback */}
          <section className="card-flat p-3">
            <button
              type="button"
              aria-expanded={pasteOpen}
              onClick={() => setPasteOpen((v) => !v)}
              className="flex w-full items-center justify-between text-xs font-bold text-ink"
            >
              <span className="flex items-center gap-1.5">
                <ClipboardPaste className="h-3.5 w-3.5 text-brand" aria-hidden="true" />
                {t("paste.toggle")}
              </span>
              <span className="text-dim">
                {pasteOpen ? t("paste.hide") : t("paste.open")}
              </span>
            </button>

            {pasteOpen && (
              <div className="mt-2.5 space-y-2">
                <textarea
                  rows={3}
                  value={pasteText}
                  onChange={(e) => setPasteText(e.target.value)}
                  placeholder={t("paste.placeholder")}
                  aria-label={t("paste.toggle")}
                  className="field font-mono text-xs"
                />
                {parsedPasteItems.length > 0 && (
                  <button
                    type="button"
                    disabled={submittingPaste}
                    onClick={() => void handleSubmitPaste()}
                    className="btn btn-hit btn-block btn-sm"
                  >
                    <Send className="h-3.5 w-3.5" aria-hidden="true" />
                    {submittingPaste
                      ? t("paste.submitting")
                      : parsedPasteItems.length === 1
                        ? t("paste.submitSingle")
                        : t("paste.submitMulti", {
                            count: parsedPasteItems.length,
                          })}
                  </button>
                )}
              </div>
            )}
          </section>

          {/* Recent Extension Submissions */}
          {state.recentSubmissions.length > 0 && (
            <section className="card-flat space-y-1.5 p-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-ink">
                  {t("recent.title")}
                </span>
                <button
                  type="button"
                  onClick={() =>
                    void sendRuntime<ExtensionState>(
                      { type: "CLEAR_RECENT" },
                      t("error.commFailed"),
                    ).then(setState)
                  }
                  className="text-[11px] text-faint hover:text-ink"
                >
                  {t("recent.clear")}
                </button>
              </div>
              <ul className="space-y-1">
                {state.recentSubmissions.slice(0, 5).map((item) => {
                  const g = getGame(item.gameSlug);
                  return (
                    <li
                      key={`${item.id}-${item.submittedAt}`}
                      className="flex items-center justify-between text-xs text-dim"
                    >
                      <span className="truncate">
                        {g?.icon ?? "🎯"} {g?.name ?? item.gameSlug}{" "}
                        <span className="font-mono-num">
                          #{item.puzzleNumber}
                        </span>
                      </span>
                      <span className="badge badge-good font-mono-num">
                        {item.summaryLabel}
                      </span>
                    </li>
                  );
                })}
              </ul>
            </section>
          )}
        </div>
      )}

      {/* Give Up Confirmation Modal */}
      <dialog
        ref={giveUpDialogRef}
        aria-labelledby="ext-give-up-title"
        {...({ closedby: "any" } as Record<string, unknown>)}
        className="m-auto w-[calc(100%-28px)] max-w-[348px] bg-transparent p-0 text-ink"
      >
        {giveUpTarget && (
          <div className="card space-y-3 p-4">
            <div className="flex items-start justify-between gap-2">
              <div className="flex min-w-0 items-center gap-2">
                <GameBadge
                  icon={giveUpTarget.icon}
                  accent={giveUpTarget.accentColor}
                  size={30}
                />
                <h1
                  id="ext-give-up-title"
                  className="font-display-h text-base text-ink"
                >
                  {t("giveUp.confirmTitle", {
                    game: giveUpTarget.name,
                    puzzle: giveUpTarget.puzzleNumber,
                  })}
                </h1>
              </div>
              <button
                type="button"
                disabled={submittingGiveUp}
                onClick={() => {
                  setGiveUpTarget(null);
                  setGiveUpError(null);
                }}
                aria-label={t("giveUp.cancel")}
                className="btn btn-ghost btn-sm min-h-6 shrink-0 px-1.5"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>

            <p className="text-xs text-dim">{t("giveUp.confirmBody")}</p>

            {giveUpError && (
              <div role="alert" className="alert alert-bad text-xs">
                <span>{giveUpError}</span>
              </div>
            )}

            <div className="flex justify-end gap-2">
              <button
                type="button"
                autoFocus
                disabled={submittingGiveUp}
                onClick={() => {
                  setGiveUpTarget(null);
                  setGiveUpError(null);
                }}
                className="btn btn-secondary btn-sm"
              >
                {t("giveUp.cancel")}
              </button>
              <button
                type="button"
                disabled={submittingGiveUp}
                onClick={() => void handleConfirmGiveUp()}
                className="btn btn-danger btn-sm"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
                {t("giveUp.confirmBtn")}
              </button>
            </div>
          </div>
        )}
      </dialog>
    </div>
  );
}
