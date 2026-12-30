import type {
  ConnectionStatusResponse,
  RuntimeRequest,
  RuntimeResponse,
  StateResponse,
  TabPushMessage,
} from "../shared/messages.js";
import {
  normalizeExtensionLanguage,
  normalizeThemeMode,
} from "../shared/types.js";

const EXTENSION_CHANNEL = "compdle-extension";

function postToPage(payload: Record<string, unknown>) {
  window.postMessage(
    {
      channel: EXTENSION_CHANNEL,
      from: "ext",
      ...payload,
    },
    window.location.origin,
  );
}

function sendRuntime<T>(message: RuntimeRequest): Promise<RuntimeResponse<T>> {
  return chrome.runtime.sendMessage<RuntimeResponse<T>>(message);
}

async function announceReady() {
  const version = chrome.runtime.getManifest().version;
  const res = await sendRuntime<ConnectionStatusResponse>({
    type: "GET_CONNECTION_STATUS",
  }).catch(() => null);
  const status = res && res.ok ? res.data : null;
  postToPage({
    type: "EXT_READY",
    version,
    connected: Boolean(status?.connected),
    user: status?.user ?? null,
  });
}

window.addEventListener("message", (event) => {
  if (event.source !== window || event.origin !== window.location.origin) {
    return;
  }
  const data = event.data as {
    channel?: string;
    from?: string;
    type?: string;
    token?: string;
    expiresAt?: string;
    theme?: string;
    locale?: string;
    date?: string;
    trackedSlugs?: string[];
    completedSlugs?: string[];
    syncRevision?: number;
    scopes?: string[];
    gameSlugs?: string[];
    user?: { id: string; name: string; email?: string; isGuest?: boolean };
  } | null;

  if (
    !data ||
    data.channel !== EXTENSION_CHANNEL ||
    data.from !== "web" ||
    typeof data.type !== "string"
  ) {
    return;
  }

  if (data.type === "WEB_PING") {
    void announceReady();
    return;
  }

  if (data.type === "WEB_SESSION_TOKEN" && data.token && data.user) {
    void sendRuntime<StateResponse>({
      type: "SYNC_FROM_WEB_SESSION",
      token: data.token,
      expiresAt: data.expiresAt,
      user: data.user,
    }).then((res) => {
      if (res.ok) {
        postToPage({
          type: "EXT_SESSION_STATE",
          connected: Boolean(res.data.auth),
          user: res.data.auth?.user ?? null,
        });
      }
    });
    return;
  }

  if (data.type === "WEB_SIGNED_OUT") {
    void sendRuntime<StateResponse>({
      type: "SIGN_OUT",
      fromWeb: true,
    }).then((res) => {
      if (res.ok) {
        postToPage({
          type: "EXT_SESSION_STATE",
          connected: Boolean(res.data.auth),
          user: res.data.auth?.user ?? null,
        });
      }
    });
    return;
  }

  if (data.type === "WEB_THEME_CHANGED" && typeof data.theme === "string") {
    void sendRuntime({
      type: "UPDATE_SETTINGS",
      patch: { theme: normalizeThemeMode(data.theme) },
    });
    return;
  }

  if (data.type === "WEB_LOCALE_CHANGED" && typeof data.locale === "string") {
    void sendRuntime({
      type: "UPDATE_SETTINGS",
      patch: { language: normalizeExtensionLanguage(data.locale) },
    });
    return;
  }

  if (
    data.type === "WEB_SYNC_DAILY_SNAPSHOT" &&
    typeof data.date === "string" &&
    Array.isArray(data.trackedSlugs) &&
    Array.isArray(data.completedSlugs)
  ) {
    void sendRuntime({
      type: "SYNC_DAILY_SNAPSHOT",
      date: data.date,
      trackedSlugs: data.trackedSlugs,
      completedSlugs: data.completedSlugs,
      ...(typeof data.syncRevision === "number"
        ? { syncRevision: data.syncRevision }
        : {}),
    });
    return;
  }

  if (data.type === "WEB_DATA_CHANGED" && Array.isArray(data.scopes)) {
    void sendRuntime({
      type: "WEB_DATA_CHANGED",
      scopes: data.scopes,
      date: typeof data.date === "string" ? data.date : undefined,
      gameSlugs: Array.isArray(data.gameSlugs) ? data.gameSlugs : undefined,
    });
  }
});

chrome.runtime.onMessage.addListener((raw) => {
  const msg = raw as TabPushMessage | null;
  if (!msg || typeof msg.type !== "string") return;

  if (msg.type === "EXT_SCORE_SUBMITTED") {
    postToPage({
      type: "EXT_SCORE_SUBMITTED",
      gameSlugs: msg.gameSlugs,
      count: msg.count,
    });
    return;
  }

  if (msg.type === "EXT_SESSION_STATE") {
    postToPage({
      type: "EXT_SESSION_STATE",
      connected: msg.connected,
      user: msg.user,
    });
    return;
  }

  if (msg.type === "EXT_REQUEST_TOKEN") {
    postToPage({ type: "EXT_REQUEST_TOKEN" });
  }
});

void announceReady();
