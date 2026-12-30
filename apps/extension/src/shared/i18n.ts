import {
  SUPPORTED_LOCALES,
  detectBrowserLocale,
  type Locale,
} from "@compdle/shared";
import { ar, bn, hi, id, ja, ko, th, vi, zhCN, zhTW } from "./locales-asia-mena.js";
import { de, es, fr, it, nl, pl, pt, ru, tr, uk } from "./locales-european.js";
import type { ExtensionLanguage } from "./types.js";

export const extEn = {
  "header.openCompdleTitle": "Open Compdle",
  "header.refresh": "Refresh",
  "header.settings": "Extension settings",
  "settings.title": "Extension Settings",
  "settings.close": "Close settings",
  "settings.autoCaptureTitle": "Auto-detect Share buttons",
  "settings.autoCaptureDesc":
    "Listen for Share clicks on supported game sites. Turn off to use manual paste only.",
  "settings.autoSubmitTitle": "Auto-submit on Share",
  "settings.autoSubmitDesc":
    "Save scores automatically when you click Share on game sites.",
  "settings.inPageToastTitle": "In-page confirmation",
  "settings.inPageToastDesc":
    "Show a toast on the game page when a score is saved.",
  "settings.badgeTitle": "Remaining games badge",
  "settings.badgeDesc":
    "Show a yellow badge count for unlocked daily games left to play.",
  "settings.theme": "Theme",
  "settings.themeMorning": "Morning",
  "settings.themeEvening": "Evening",
  "settings.language": "Language",
  "settings.languageAuto": "Auto ({language})",
  "settings.manageGamesTitle": "Manage games",
  "settings.manageGamesDesc": "Add or remove your daily games on Compdle.",
  "pending.title": "Queued scores ({count})",
  "pending.submitAll": "Submit all",
  "pending.sending": "Sending...",
  "pending.dismiss": "Dismiss queued score",
  "auth.title": "Connect Compdle",
  "auth.subtitle":
    "Sign in once to auto-submit daily puzzle results whenever you click Share.",
  "auth.checking": "Checking Compdle session...",
  "auth.connectWeb": "Connect with Compdle Web / Google",
  "auth.orEmail": "or email & password",
  "auth.emailLabel": "Email",
  "auth.passwordLabel": "Password",
  "auth.signingIn": "Signing in...",
  "auth.login": "Log in",
  "auth.needAccount": "Need an account?",
  "auth.signupLink": "Sign up on Compdle",
  "account.autoSubmitActive": "Auto-submit active on Share",
  "account.manualConfirmMode": "Manual confirm mode",
  "account.dailyBtn": "Daily",
  "account.signOut": "Sign out",
  "checklist.title": "Today's Checklist",
  "checklist.empty":
    "Pick daily games or join a group on Compdle to see quick links here.",
  "checklist.unlocksIn": "Unlocks in {time}",
  "checklist.play": "Play",
  "checklist.giveUp": "Give up",
  "checklist.giveUpGame": "Give up on {game}",
  "checklist.groupGames": "Group games",
  "checklist.personalGames": "Personal games",
  "checklist.allDone": "All {count} done!",
  "checklist.yourGroups": "Your Groups",
  "checklist.finishMore": "Finish {remaining} more for a full day",
  "checklist.loadingGames": "Loading games",
  "score.failed": "Failed",
  "giveUp.confirmTitle": "Give up on {game} #{puzzle}?",
  "giveUp.confirmBody":
    "Marks today's puzzle as complete with a score of 0 (Failed). You can still submit a real score later to replace it.",
  "giveUp.confirmBtn": "Mark as Failed",
  "giveUp.cancel": "Cancel",
  "giveUp.success": "Marked {game} as Failed (0 pts).",
  "error.giveUpFailed": "Could not mark puzzle as failed.",
  "paste.toggle": "Manual paste fallback",
  "paste.hide": "Hide",
  "paste.open": "Open",
  "paste.placeholder": "Paste any Wordle, Connections, Strands... share text",
  "paste.submitting": "Submitting...",
  "paste.submitSingle": "Submit 1 result",
  "paste.submitMulti": "Submit {count} results",
  "recent.title": "Recently auto-logged",
  "recent.clear": "Clear",
  "status.submittedPending": "Submitted queued scores to Compdle!",
  "status.loggedSingle": "Logged {game}!",
  "status.loggedMulti": "Logged {count} scores!",
  "error.signInFirst": "Please sign in first.",
  "error.submitFailed": "Submit failed",
  "error.signInFailed": "Sign in failed",
  "error.connectFailed": "Could not connect to Compdle",
  "error.submitPendingFailed": "Could not submit queued scores",
  "error.commFailed": "Extension communication failed",
  "toast.dismiss": "Dismiss",
  "toast.couldNotSubmit": "Could not submit score",
  "toast.savedMulti": "Saved {count} scores to Compdle",
  "toast.savedSingle": "Saved {game} #{num} ({summary})",
  "toast.savedDefault": "Saved to Compdle",
  "toast.alreadyLogged": "Already logged on Compdle.",
  "toast.synced": "Synced automatically to your Compdle daily checklist & groups.",
  "toast.openCompdle": "Open Compdle",
  "toast.readyToSubmit": "Ready to submit to Compdle.",
  "toast.submitScore": "Submit Score",
  "toast.queuedTitle": "{game} #{num} queued",
  "toast.queuedSubtitle": "Sign in to Compdle to sync this score automatically.",
  "toast.signIn": "Sign in",
  "toast.syncFailed": "Compdle sync failed",
  "toast.retry": "Retry",
} as const;

export type ExtTranslationKey = keyof typeof extEn;
export type ExtTranslations = Record<ExtTranslationKey, string>;

const DICTIONARIES: Record<Locale, ExtTranslations> = {
  en: extEn,
  es,
  fr,
  de,
  pt,
  it,
  nl,
  pl,
  ru,
  uk,
  ar,
  hi,
  bn,
  "zh-CN": zhCN,
  "zh-TW": zhTW,
  ja,
  ko,
  tr,
  id,
  vi,
  th,
};

export function detectExtensionBrowserLocale(
  extraCandidates?: readonly string[],
): Locale {
  const candidates: string[] = [];
  if (extraCandidates) candidates.push(...extraCandidates);

  try {
    const uiLang =
      typeof chrome !== "undefined" ? chrome.i18n?.getUILanguage?.() : undefined;
    if (uiLang) candidates.push(uiLang);
  } catch {
    // Ignore when chrome.i18n is unavailable (e.g. unit tests)
  }

  if (typeof navigator !== "undefined") {
    if (Array.isArray(navigator.languages)) {
      candidates.push(...navigator.languages);
    }
    if (navigator.language) {
      candidates.push(navigator.language);
    }
  }

  return detectBrowserLocale(candidates);
}

export function resolveExtensionLocale(
  language: ExtensionLanguage | undefined,
  extraCandidates?: readonly string[],
): Locale {
  if (language && language !== "auto") {
    return language;
  }
  return detectExtensionBrowserLocale(extraCandidates);
}

export function getLocaleLabel(locale: Locale): string {
  return SUPPORTED_LOCALES.find((l) => l.code === locale)?.label ?? locale;
}

export function translateExt(
  locale: Locale,
  key: ExtTranslationKey,
  vars?: Record<string, string | number>,
): string {
  const dict = DICTIONARIES[locale] ?? extEn;
  let template = dict[key] ?? extEn[key] ?? key;
  if (vars) {
    for (const [k, v] of Object.entries(vars)) {
      template = template.replaceAll(`{${k}}`, String(v));
    }
  }
  return template;
}
