import {
  clearAuthTokens,
  setAuthTokens,
} from "@/lib/auth/token-storage";
import {
  AuthError,
  type AuthService,
  type AuthSession,
  type AuthTokens,
  type ConfirmSignUpInput,
  type SignInInput,
  type SignUpInput,
  type SignUpResult,
} from "@/types";

const MOCK_USER_STORAGE_KEY = "my_bookmark.mock_auth_user";

function isBrowser(): boolean {
  return typeof window !== "undefined";
}

function buildMockSession(email: string): AuthSession {
  const normalizedEmail = email.trim().toLowerCase();
  const sub = `mock-${normalizedEmail}`;
  const tokens: AuthTokens = {
    accessToken: `mock-access-token.${btoa(normalizedEmail)}`,
    idToken: `mock-id-token.${btoa(normalizedEmail)}`,
    expiresAt: Date.now() + 60 * 60 * 1000,
  };
  return {
    user: { sub, email: normalizedEmail },
    tokens,
  };
}

export const mockAuthService: AuthService = {
  async getSession(): Promise<AuthSession | null> {
    if (!isBrowser()) {
      return null;
    }

    const raw = window.localStorage.getItem(MOCK_USER_STORAGE_KEY);
    if (!raw) {
      return null;
    }

    try {
      const parsed = JSON.parse(raw) as AuthSession;
      if (!parsed.user?.email || !parsed.tokens?.accessToken) {
        return null;
      }
      setAuthTokens(parsed.tokens);
      return parsed;
    } catch {
      return null;
    }
  },

  async getAccessToken(): Promise<string | null> {
    const session = await this.getSession();
    return session?.tokens.accessToken ?? null;
  },

  async signIn({ email, password }: SignInInput): Promise<AuthSession> {
    if (!isBrowser()) {
      throw new AuthError("BrowserOnly", "Chỉ hỗ trợ trên trình duyệt.");
    }

    if (!email.trim() || !password) {
      throw new AuthError(
        "InvalidParameterException",
        "Vui lòng nhập đầy đủ email và mật khẩu.",
      );
    }

    const session = buildMockSession(email);
    window.localStorage.setItem(MOCK_USER_STORAGE_KEY, JSON.stringify(session));
    setAuthTokens(session.tokens);
    return session;
  },

  async signUp({ email, password }: SignUpInput): Promise<SignUpResult> {
    if (!email.trim() || password.length < 8) {
      throw new AuthError(
        "InvalidPasswordException",
        "Mật khẩu mock yêu cầu tối thiểu 8 ký tự.",
      );
    }

    return {
      userSub: `mock-${email.trim().toLowerCase()}`,
      userConfirmed: false,
    };
  },

  async confirmSignUp({ code }: ConfirmSignUpInput): Promise<void> {
    if (!code.trim()) {
      throw new AuthError("CodeMismatchException", "Vui lòng nhập mã xác nhận.");
    }
  },

  async resendConfirmationCode(): Promise<void> {
    return;
  },

  async signOut(): Promise<void> {
    if (!isBrowser()) {
      return;
    }

    window.localStorage.removeItem(MOCK_USER_STORAGE_KEY);
    clearAuthTokens();
  },
};
