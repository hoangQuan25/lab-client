import type { AuthTokens } from "@/types";

const AUTH_TOKENS_STORAGE_KEY = "my_bookmark.auth_tokens";

function isBrowser(): boolean {
  return typeof window !== "undefined";
}

export function getAuthTokens(): AuthTokens | null {
  if (!isBrowser()) {
    return null;
  }

  const raw = window.localStorage.getItem(AUTH_TOKENS_STORAGE_KEY);
  if (!raw) {
    return null;
  }

  try {
    const parsed = JSON.parse(raw) as Partial<AuthTokens>;
    if (
      typeof parsed.accessToken !== "string" ||
      typeof parsed.idToken !== "string" ||
      typeof parsed.expiresAt !== "number"
    ) {
      return null;
    }

    return {
      accessToken: parsed.accessToken,
      idToken: parsed.idToken,
      refreshToken:
        typeof parsed.refreshToken === "string"
          ? parsed.refreshToken
          : undefined,
      expiresAt: parsed.expiresAt,
    };
  } catch {
    return null;
  }
}

export function setAuthTokens(tokens: AuthTokens): void {
  if (!isBrowser()) {
    return;
  }

  window.localStorage.setItem(AUTH_TOKENS_STORAGE_KEY, JSON.stringify(tokens));
}

export function clearAuthTokens(): void {
  if (!isBrowser()) {
    return;
  }

  window.localStorage.removeItem(AUTH_TOKENS_STORAGE_KEY);
}

export function isTokenExpired(tokens: AuthTokens, bufferMs = 30_000): boolean {
  return Date.now() + bufferMs >= tokens.expiresAt;
}

export function getAccessToken(): string | null {
  const tokens = getAuthTokens();
  if (!tokens || isTokenExpired(tokens)) {
    return null;
  }

  return tokens.accessToken;
}
