import { getLocalDateString } from "./messages.js";
import type { AuthSession, ExtensionUser } from "./types.js";

export interface SubmittedScoreRecord {
  id: string;
  gameSlug: string;
  puzzleNumber: number;
  puzzleDate: string;
  score: number;
  maxScore: number;
  won: boolean;
  gaveUp?: boolean;
  source?: string;
  notation: string;
  notationVersion: number;
  puzzleTitle?: string;
}

export interface ExtensionGroupSummary {
  id: string;
  name: string;
  inviteCode: string;
  gameSlugs: string[];
}

export interface DashboardSnapshot {
  groups: ExtensionGroupSummary[];
  personalGames: string[];
  todayScores: SubmittedScoreRecord[];
}

export class ApiUnauthorizedError extends Error {
  constructor(message = "Session expired") {
    super(message);
    this.name = "ApiUnauthorizedError";
  }
}

async function apiFetch<T>(
  apiUrl: string,
  path: string,
  options: {
    method?: string;
    token?: string;
    credentials?: RequestCredentials;
    body?: unknown;
  } = {},
): Promise<{ data: T; headers: Headers }> {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
  };
  if (options.token) {
    headers.Authorization = `Bearer ${options.token}`;
  }

  const res = await fetch(`${apiUrl}${path}`, {
    method: options.method ?? "GET",
    headers,
    credentials: options.credentials,
    body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
  });

  const payload = (await res.json().catch(() => ({}))) as {
    error?: string;
    message?: string;
  } & T;

  if (res.status === 401) {
    throw new ApiUnauthorizedError(payload.error || payload.message);
  }

  if (!res.ok) {
    throw new Error(
      payload.error || payload.message || `Request failed (${res.status})`,
    );
  }

  return { data: payload, headers: res.headers };
}

export async function signInWithEmail(
  apiUrl: string,
  email: string,
  password: string,
): Promise<AuthSession> {
  const { data, headers } = await apiFetch<{
    token?: string;
    user?: {
      id: string;
      name: string;
      email?: string;
      isAnonymous?: boolean;
    };
  }>(apiUrl, "/api/auth/sign-in/email", {
    method: "POST",
    body: { email: email.trim(), password },
  });

  const token = headers.get("set-auth-token") || data.token;
  if (!token || !data.user) {
    throw new Error("Login succeeded but no session token was returned.");
  }

  return {
    token,
    user: {
      id: data.user.id,
      name: data.user.name,
      email: data.user.email,
      isGuest: Boolean(data.user.isAnonymous),
    },
    syncedFromWeb: false,
  };
}

export async function exchangeWebCookieForToken(
  apiUrl: string,
): Promise<AuthSession | null> {
  try {
    const { data } = await apiFetch<{
      token: string;
      expiresAt?: string;
      user: ExtensionUser;
    }>(apiUrl, "/v1/auth/extension-token", {
      method: "POST",
      credentials: "include",
    });

    if (!data.token || !data.user) return null;
    return {
      token: data.token,
      expiresAt: data.expiresAt,
      user: data.user,
      syncedFromWeb: true,
    };
  } catch {
    return null;
  }
}

export async function verifyBearerSession(
  apiUrl: string,
  token: string,
): Promise<ExtensionUser | null> {
  try {
    const { data } = await apiFetch<{
      user?: {
        id: string;
        name: string;
        email?: string;
        isAnonymous?: boolean;
      };
    } | null>(apiUrl, "/api/auth/get-session", {
      token,
    });
    if (!data?.user) return null;
    return {
      id: data.user.id,
      name: data.user.name,
      email: data.user.email,
      isGuest: Boolean(data.user.isAnonymous),
    };
  } catch {
    return null;
  }
}

export async function submitExtensionScore(
  apiUrl: string,
  token: string,
  text: string,
): Promise<{ scores: SubmittedScoreRecord[] }> {
  const localToday = getLocalDateString();
  const { data } = await apiFetch<{
    score: SubmittedScoreRecord;
    scores: SubmittedScoreRecord[];
  }>(apiUrl, "/v1/scores", {
    method: "POST",
    token,
    body: { text, source: "extension", puzzleDate: localToday },
  });
  return { scores: data.scores ?? [data.score] };
}

export async function giveUpExtensionScore(
  apiUrl: string,
  token: string,
  gameSlug: string,
  puzzleDate: string,
): Promise<{ score: SubmittedScoreRecord }> {
  const { data } = await apiFetch<{
    score: SubmittedScoreRecord;
  }>(apiUrl, "/v1/scores/give-up", {
    method: "POST",
    token,
    body: { gameSlug, puzzleDate },
  });
  return { score: data.score };
}

export interface ExtensionSyncStatus {
  serverTime: string;
  userRevision: number;
  scopes: {
    scores: number;
    games: number;
    groups: number;
    presets: number;
    profile: number;
  };
  groupRevisions: Record<string, number>;
}

export async function fetchSyncStatus(
  apiUrl: string,
  token: string,
): Promise<ExtensionSyncStatus> {
  const { data } = await apiFetch<ExtensionSyncStatus>(
    apiUrl,
    "/v1/sync/status",
    { token },
  );
  return data;
}

export async function fetchDashboardSnapshot(
  apiUrl: string,
  token: string,
  localToday: string,
  isGuest = false,
): Promise<DashboardSnapshot> {
  const [groupsRes, gamesRes, scoresRes] = await Promise.all([
    apiFetch<{ groups: ExtensionGroupSummary[] }>(apiUrl, "/v1/groups", {
      token,
    }),
    isGuest
      ? Promise.resolve({ data: { gameSlugs: [] } })
      : apiFetch<{ gameSlugs: string[] }>(apiUrl, "/v1/me/games", { token }),
    apiFetch<{ scores: SubmittedScoreRecord[] }>(
      apiUrl,
      `/v1/scores/me?date=${encodeURIComponent(localToday)}`,
      { token },
    ),
  ]);

  return {
    groups: groupsRes.data.groups ?? [],
    personalGames: gamesRes.data.gameSlugs ?? [],
    todayScores: scoresRes.data.scores ?? [],
  };
}
