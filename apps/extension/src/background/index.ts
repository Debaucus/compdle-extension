import {
  handleBadgeAlarm,
  handleRuntimeMessage,
  refreshBadgeIfCacheStale,
  refreshDailyBadge,
} from "./handlers.js";
import type { RuntimeRequest } from "../shared/messages.js";
import type { ExtensionState } from "../shared/types.js";

chrome.runtime.onInstalled.addListener(() => {
  void refreshDailyBadge();
});

chrome.runtime.onStartup?.addListener(() => {
  void refreshDailyBadge();
});

chrome.alarms?.onAlarm.addListener((alarm) => {
  void handleBadgeAlarm(alarm.name);
});

void refreshDailyBadge();

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (!message || typeof (message as { type?: unknown }).type !== "string") {
    return false;
  }

  const req = message as RuntimeRequest;
  void handleRuntimeMessage(req, sender).then((res) => {
    sendResponse(res);
    if (!res.ok) return;

    if (
      (req.type === "SIGN_IN_EMAIL" ||
        req.type === "SYNC_FROM_WEB_SESSION" ||
        req.type === "TRY_SYNC_FROM_BROWSER") &&
      (res.data as ExtensionState | undefined)?.auth
    ) {
      void refreshDailyBadge();
    } else if (
      req.type === "UPDATE_SETTINGS" &&
      req.patch.showRemainingBadge === true
    ) {
      void refreshBadgeIfCacheStale();
    }
  });
  return true;
});
