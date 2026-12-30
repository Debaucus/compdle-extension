import type { Locale } from "@compdle/shared";
import type {
  AuthSession,
  ExtensionSettings,
  ExtensionState,
  ExtensionUser,
  RecentSubmission,
  ThemeMode,
} from "./types.js";

export type CaptureOutcome =
  | {
      status: "submitted";
      submissions: RecentSubmission[];
      webUrl: string;
      showToast: boolean;
      theme: ThemeMode;
      locale: Locale;
    }
  | {
      status: "duplicate";
      submissions: RecentSubmission[];
      webUrl: string;
      showToast: boolean;
      theme: ThemeMode;
      locale: Locale;
    }
  | {
      status: "needs_confirm";
      pendingId: string;
      summaryLabel: string;
      gameSlug: string;
      puzzleNumber: number;
      webUrl: string;
      theme: ThemeMode;
      locale: Locale;
    }
  | {
      status: "needs_login";
      pendingId: string;
      summaryLabel: string;
      gameSlug: string;
      puzzleNumber: number;
      webUrl: string;
      theme: ThemeMode;
      locale: Locale;
    }
  | {
      status: "ignored";
    }
  | {
      status: "error";
      message: string;
      pendingId?: string;
      webUrl: string;
      theme: ThemeMode;
      locale: Locale;
    };

export type RuntimeRequest =
  | { type: "GET_STATE" }
  | { type: "GET_CONNECTION_STATUS" }
  | { type: "SIGN_IN_EMAIL"; email: string; password: string }
  | {
      type: "SYNC_FROM_WEB_SESSION";
      token: string;
      expiresAt?: string;
      user: ExtensionUser;
    }
  | { type: "TRY_SYNC_FROM_BROWSER" }
  | { type: "SIGN_OUT"; fromWeb?: boolean }
  | { type: "UPDATE_SETTINGS"; patch: Partial<ExtensionSettings> }
  | { type: "CAPTURED_SHARE_TEXT"; text: string; pageUrl?: string }
  | { type: "SUBMIT_TEXT"; text: string; pendingId?: string }
  | { type: "GIVE_UP_SCORE"; gameSlug: string; puzzleDate: string }
  | { type: "SUBMIT_ALL_PENDING" }
  | { type: "DISMISS_PENDING"; id: string }
  | { type: "CLEAR_RECENT" }
  | {
      type: "SYNC_DAILY_SNAPSHOT";
      date: string;
      trackedSlugs: string[];
      completedSlugs: string[];
      syncRevision?: number;
    }
  | {
      type: "WEB_DATA_CHANGED";
      scopes: string[];
      date?: string;
      gameSlugs?: string[];
    };

export type RuntimeResponse<T = unknown> =
  | { ok: true; data: T }
  | { ok: false; error: string };

export type TabPushMessage =
  | { type: "EXT_SCORE_SUBMITTED"; gameSlugs: string[]; count: number }
  | {
      type: "EXT_SESSION_STATE";
      connected: boolean;
      user: AuthSession["user"] | null;
    }
  | { type: "EXT_REQUEST_TOKEN" };

export function getLocalDateString(date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export type StateResponse = ExtensionState;

export interface ConnectionStatusResponse {
  connected: boolean;
  user: ExtensionUser | null;
}
