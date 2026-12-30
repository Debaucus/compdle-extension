const HOOK_CHANNEL = "compdle-game-hook";
const HOOK_CTL_CHANNEL = "compdle-game-hook-ctl";
const DEDUPE_MS = 1500;
const GESTURE_WINDOW_MS = 2500;

let lastText = "";
let lastAt = 0;
let lastGestureAt = 0;
let hookEnabled = true;

function recordTrustedGesture(event: Event) {
  if (event.isTrusted) {
    lastGestureAt = Date.now();
  }
}

for (const eventName of ["pointerdown", "mousedown", "touchstart", "keydown"] as const) {
  window.addEventListener(eventName, recordTrustedGesture, {
    capture: true,
    passive: true,
  });
}

function hasRecentGesture(): boolean {
  return lastGestureAt > 0 && Date.now() - lastGestureAt <= GESTURE_WINDOW_MS;
}

function isSensitiveInputTarget(el: Element | null): boolean {
  if (!el) return false;
  if (el instanceof HTMLInputElement) return true;
  if (el instanceof HTMLElement && el.isContentEditable) return true;
  return false;
}

function isWritableTextArea(el: Element | null): boolean {
  return el instanceof HTMLTextAreaElement && !el.readOnly && !el.disabled;
}

window.addEventListener("message", (event) => {
  if (event.source !== window || event.origin !== window.location.origin) {
    return;
  }
  const data = event.data as {
    channel?: string;
    type?: string;
    enabled?: unknown;
  } | null;
  if (
    !data ||
    data.channel !== HOOK_CTL_CHANNEL ||
    data.type !== "SET_ENABLED" ||
    typeof data.enabled !== "boolean"
  ) {
    return;
  }
  hookEnabled = data.enabled;
});

function emitCapturedText(raw: unknown) {
  if (!hookEnabled || !hasRecentGesture()) return;
  if (typeof raw !== "string") return;
  const text = raw.trim();
  if (!text || text.length > 8000) return;

  const now = Date.now();
  if (text === lastText && now - lastAt < DEDUPE_MS) return;
  lastText = text;
  lastAt = now;

  window.postMessage(
    {
      channel: HOOK_CHANNEL,
      text,
      pageUrl: window.location.href,
    },
    window.location.origin,
  );
}

// Intercept navigator.clipboard.writeText used by Share buttons across puzzle sites
try {
  const clipboard = navigator.clipboard;
  if (clipboard && typeof clipboard.writeText === "function") {
    const originalWriteText = clipboard.writeText.bind(clipboard);
    const wrappedWriteText = function (
      this: Clipboard,
      data: string,
    ): Promise<void> {
      emitCapturedText(data);
      return originalWriteText(data);
    };
    try {
      Object.defineProperty(clipboard, "writeText", {
        value: wrappedWriteText,
        configurable: true,
        writable: true,
      });
    } catch {
      clipboard.writeText = wrappedWriteText;
    }
  }
} catch {
  // Ignore if clipboard API is locked down
}

// Intercept navigator.share({ text }) on browsers/sites that invoke Web Share
try {
  if (typeof navigator.share === "function") {
    const originalShare = navigator.share.bind(navigator);
    const wrappedShare = function (
      this: Navigator,
      data?: ShareData,
    ): Promise<void> {
      if (data?.text) {
        emitCapturedText(data.text);
      }
      return originalShare(data);
    };
    try {
      Object.defineProperty(navigator, "share", {
        value: wrappedShare,
        configurable: true,
        writable: true,
      });
    } catch {
      navigator.share = wrappedShare;
    }
  }
} catch {
  // Ignore if share API is locked down
}

// Fallback: intercept document copy events (e.g. execCommand('copy'))
// Never inspects <input> / contentEditable targets or raw activeElement.value.
document.addEventListener(
  "copy",
  (event) => {
    if (!hookEnabled || !hasRecentGesture()) return;
    try {
      const active = document.activeElement;
      if (isSensitiveInputTarget(active)) return;

      const clipText = event.clipboardData?.getData("text/plain");
      if (clipText) {
        emitCapturedText(clipText);
        return;
      }

      if (isWritableTextArea(active)) return;
      const selected = window.getSelection()?.toString();
      if (selected) {
        emitCapturedText(selected);
      }
    } catch {
      // Ignore clipboard read failures
    }
  },
  true,
);
