import { getGame, parseMultipleShareTexts } from "@compdle/games";
import {
  BRAND_TILE_COLORS,
  THEME_PALETTES,
  getLocaleDir,
  localizeWebUrl,
  type Locale,
} from "@compdle/shared";
import { translateExt } from "../shared/i18n.js";
import type {
  CaptureOutcome,
  RuntimeRequest,
  RuntimeResponse,
} from "../shared/messages.js";
import { STORAGE_KEY } from "../shared/storage.js";
import type { ExtensionState, ThemeMode } from "../shared/types.js";

const HOOK_CHANNEL = "compdle-game-hook";
const HOOK_CTL_CHANNEL = "compdle-game-hook-ctl";
const TOAST_HOST_ID = "compdle-ext-toast-host";

let hideTimer: ReturnType<typeof setTimeout> | null = null;
let autoCaptureEnabled = true;

function syncHookEnabled(enabled: boolean) {
  autoCaptureEnabled = enabled;
  window.postMessage(
    {
      channel: HOOK_CTL_CHANNEL,
      type: "SET_ENABLED",
      enabled,
    },
    window.location.origin,
  );
}

function readAutoCaptureSetting() {
  if (typeof chrome === "undefined" || !chrome.storage?.local) return;
  chrome.storage.local
    .get<{ [STORAGE_KEY]?: Partial<ExtensionState> }>(STORAGE_KEY)
    .then((data) => {
      const enabled = data[STORAGE_KEY]?.settings?.autoCapture;
      syncHookEnabled(enabled ?? true);
    })
    .catch(() => {});
}

readAutoCaptureSetting();

if (typeof chrome !== "undefined" && chrome.storage?.onChanged) {
  chrome.storage.onChanged.addListener((changes, areaName) => {
    if (areaName !== "local" || !(STORAGE_KEY in changes)) return;
    const change = changes[STORAGE_KEY] as {
      newValue?: Partial<ExtensionState>;
    };
    const enabled = change?.newValue?.settings?.autoCapture;
    syncHookEnabled(enabled ?? true);
  });
}

function sendRuntime<T>(message: RuntimeRequest): Promise<RuntimeResponse<T>> {
  return chrome.runtime.sendMessage<RuntimeResponse<T>>(message);
}

function removeToast() {
  if (hideTimer) {
    clearTimeout(hideTimer);
    hideTimer = null;
  }
  document.getElementById(TOAST_HOST_ID)?.remove();
}

function showToast(options: {
  theme: ThemeMode;
  locale: Locale;
  tone: "good" | "warn" | "bad";
  title: string;
  subtitle: string;
  actionLabel?: string;
  actionVariant?: "primary" | "hit";
  onAction?: () => void;
  linkUrl?: string;
  linkLabel?: string;
  autoCloseMs?: number;
}) {
  removeToast();
  const rootParent = document.body ?? document.documentElement;
  if (!rootParent) return;

  const t = THEME_PALETTES[options.theme] ?? THEME_PALETTES.morning;

  const host = document.createElement("div");
  host.id = TOAST_HOST_ID;
  host.style.cssText =
    "position:fixed;right:16px;bottom:16px;z-index:2147483647;font-family:Inter,system-ui,-apple-system,sans-serif;";

  const shadow = host.attachShadow({ mode: "open" });

  const accentColor =
    options.tone === "good"
      ? t.good
      : options.tone === "warn"
        ? t.warn
        : t.bad;

  const style = document.createElement("style");
  style.textContent = `
    .toast {
      width: 320px;
      max-width: calc(100vw - 32px);
      background: ${t.surface};
      color: ${t.ink};
      border: ${t.borderWidth} solid ${t.line};
      border-radius: ${t.radiusCard};
      padding: 12px 14px;
      box-shadow: ${t.shadowCard};
      display: flex;
      flex-direction: column;
      gap: 8px;
      animation: compdle-rise 180ms ease-out;
    }
    @keyframes compdle-rise {
      from { opacity: 0; transform: translateY(10px); }
      to { opacity: 1; transform: translateY(0); }
    }
    .top {
      display: flex;
      align-items: flex-start;
      justify-content: space-between;
      gap: 10px;
    }
    .brand {
      display: flex;
      align-items: center;
      gap: 8px;
      min-width: 0;
    }
    .mark {
      width: 22px;
      height: 22px;
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 2px;
      box-sizing: border-box;
      flex-shrink: 0;
    }
    .tile { border-radius: 3px; }
    .title {
      font-size: 13px;
      font-weight: 700;
      color: ${t.ink};
      line-height: 1.25;
    }
    .subtitle {
      font-size: 12px;
      color: ${t.dim};
      line-height: 1.35;
      margin-top: 2px;
    }
    .dot {
      display: inline-block;
      width: 7px;
      height: 7px;
      border-radius: 999px;
      background: ${accentColor};
      margin-right: 5px;
      vertical-align: middle;
    }
    .close {
      background: transparent;
      border: none;
      color: ${t.faint};
      cursor: pointer;
      font-size: 16px;
      line-height: 1;
      padding: 2px 4px;
      border-radius: 6px;
    }
    .close:hover { color: ${t.ink}; background: ${t.hoverBg}; }
    .actions {
      display: flex;
      align-items: center;
      gap: 8px;
      padding-left: 30px;
    }
    .btn {
      font-size: 12px;
      font-weight: 700;
      border-radius: ${t.radiusCtl};
      padding: 6px 11px;
      cursor: pointer;
      border: 1px solid transparent;
      text-decoration: none;
      display: inline-flex;
      align-items: center;
      gap: 4px;
    }
    .btn-primary {
      background: ${t.brand};
      color: ${t.onbrand};
      box-shadow: ${t.shadowBtn};
    }
    .btn-hit {
      background: ${t.hit};
      color: ${t.onhit};
      box-shadow: 0 2px 0 #2e6e35, 0 4px 12px -4px rgba(76, 161, 84, 0.3);
    }
    .btn-secondary {
      background: ${t.sunken};
      color: ${t.ink};
      border-color: ${t.line};
    }
  `;

  const card = document.createElement("div");
  card.className = "toast";
  card.dir = getLocaleDir(options.locale);

  const top = document.createElement("div");
  top.className = "top";

  const brand = document.createElement("div");
  brand.className = "brand";

  const mark = document.createElement("div");
  mark.className = "mark";
  for (const hex of BRAND_TILE_COLORS) {
    const t = document.createElement("span");
    t.className = "tile";
    t.style.background = hex;
    mark.appendChild(t);
  }

  const textWrap = document.createElement("div");
  const titleEl = document.createElement("div");
  titleEl.className = "title";
  const dot = document.createElement("span");
  dot.className = "dot";
  titleEl.appendChild(dot);
  titleEl.appendChild(document.createTextNode(options.title));

  const subEl = document.createElement("div");
  subEl.className = "subtitle";
  subEl.textContent = options.subtitle;

  textWrap.append(titleEl, subEl);
  brand.append(mark, textWrap);

  const closeBtn = document.createElement("button");
  closeBtn.type = "button";
  closeBtn.className = "close";
  closeBtn.setAttribute(
    "aria-label",
    translateExt(options.locale, "toast.dismiss"),
  );
  closeBtn.textContent = "×";
  closeBtn.addEventListener("click", removeToast);

  top.append(brand, closeBtn);
  card.appendChild(top);

  if (options.actionLabel || options.linkUrl) {
    const actions = document.createElement("div");
    actions.className = "actions";
    if (options.actionLabel && options.onAction) {
      const actionBtn = document.createElement("button");
      actionBtn.type = "button";
      actionBtn.className =
        options.actionVariant === "hit" ? "btn btn-hit" : "btn btn-primary";
      actionBtn.textContent = options.actionLabel;
      actionBtn.addEventListener("click", () => {
        options.onAction?.();
      });
      actions.appendChild(actionBtn);
    }
    if (options.linkUrl && options.linkLabel) {
      const link = document.createElement("a");
      link.className = "btn btn-secondary";
      link.href = options.linkUrl;
      link.target = "_blank";
      link.rel = "noreferrer";
      link.textContent = options.linkLabel;
      actions.appendChild(link);
    }
    card.appendChild(actions);
  }

  shadow.append(style, card);
  rootParent.appendChild(host);

  if (options.autoCloseMs) {
    hideTimer = setTimeout(removeToast, options.autoCloseMs);
  }
}

async function handleSubmitConfirm(
  text: string,
  pendingId: string,
  theme: ThemeMode,
  locale: Locale,
) {
  const res = await sendRuntime<CaptureOutcome>({
    type: "SUBMIT_TEXT",
    text,
    pendingId,
  });
  if (!res.ok) {
    showToast({
      theme,
      locale,
      tone: "bad",
      title: translateExt(locale, "toast.couldNotSubmit"),
      subtitle: res.error,
      autoCloseMs: 5000,
    });
    return;
  }
  renderOutcome(res.data, text);
}

function renderOutcome(outcome: CaptureOutcome, rawText: string) {
  if (outcome.status === "ignored") return;
  const loc = outcome.locale;

  if (outcome.status === "submitted" || outcome.status === "duplicate") {
    if (!outcome.showToast) return;
    const first = outcome.submissions[0];
    const gameName = first
      ? getGame(first.gameSlug)?.name ?? first.gameSlug
      : "Puzzle";
    const title =
      outcome.submissions.length > 1
        ? translateExt(loc, "toast.savedMulti", {
            count: outcome.submissions.length,
          })
        : first
          ? translateExt(loc, "toast.savedSingle", {
              game: gameName,
              num: first.puzzleNumber,
              summary: first.summaryLabel,
            })
          : translateExt(loc, "toast.savedDefault");
    showToast({
      theme: outcome.theme,
      locale: loc,
      tone: "good",
      title,
      subtitle:
        outcome.status === "duplicate"
          ? translateExt(loc, "toast.alreadyLogged")
          : translateExt(loc, "toast.synced"),
      linkUrl: localizeWebUrl(outcome.webUrl, "/daily", loc),
      linkLabel: translateExt(loc, "toast.openCompdle"),
      autoCloseMs: 4500,
    });
    return;
  }

  if (outcome.status === "needs_confirm") {
    const gameName = getGame(outcome.gameSlug)?.name ?? outcome.gameSlug;
    showToast({
      theme: outcome.theme,
      locale: loc,
      tone: "good",
      title: `${gameName} #${outcome.puzzleNumber} (${outcome.summaryLabel})`,
      subtitle: translateExt(loc, "toast.readyToSubmit"),
      actionLabel: translateExt(loc, "toast.submitScore"),
      actionVariant: "hit",
      onAction: () =>
        void handleSubmitConfirm(rawText, outcome.pendingId, outcome.theme, loc),
      autoCloseMs: 12000,
    });
    return;
  }

  if (outcome.status === "needs_login") {
    const gameName = getGame(outcome.gameSlug)?.name ?? outcome.gameSlug;
    showToast({
      theme: outcome.theme,
      locale: loc,
      tone: "warn",
      title: translateExt(loc, "toast.queuedTitle", {
        game: gameName,
        num: outcome.puzzleNumber,
      }),
      subtitle: translateExt(loc, "toast.queuedSubtitle"),
      linkUrl: localizeWebUrl(outcome.webUrl, "/login?source=extension", loc),
      linkLabel: translateExt(loc, "toast.signIn"),
      autoCloseMs: 9000,
    });
    return;
  }

  if (outcome.status === "error") {
    showToast({
      theme: outcome.theme,
      locale: loc,
      tone: "bad",
      title: translateExt(loc, "toast.syncFailed"),
      subtitle: outcome.message,
      actionLabel: outcome.pendingId
        ? translateExt(loc, "toast.retry")
        : undefined,
      onAction: outcome.pendingId
        ? () =>
            void handleSubmitConfirm(
              rawText,
              outcome.pendingId!,
              outcome.theme,
              loc,
            )
        : undefined,
      autoCloseMs: 6500,
    });
  }
}

window.addEventListener("message", (event) => {
  if (event.source !== window || event.origin !== window.location.origin) {
    return;
  }
  const data = event.data as {
    channel?: string;
    text?: string;
    pageUrl?: string;
  } | null;
  if (!data || data.channel !== HOOK_CHANNEL || typeof data.text !== "string") {
    return;
  }
  if (!autoCaptureEnabled) return;

  // Only forward text that matches a supported Compdle game parser
  const parsed = parseMultipleShareTexts(data.text);
  if (parsed.length === 0) return;

  void sendRuntime<CaptureOutcome>({
    type: "CAPTURED_SHARE_TEXT",
    text: data.text,
    pageUrl: data.pageUrl,
  }).then((res) => {
    if (res.ok) {
      renderOutcome(res.data, data.text!);
    }
  });
});
