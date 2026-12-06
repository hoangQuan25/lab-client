import {
  AuthenticationDetails,
  CognitoUser,
  CognitoUserAttribute,
  CognitoUserPool,
  type CognitoUserSession,
} from "amazon-cognito-identity-js";
import {
  clearAuthTokens,
  setAuthTokens,
} from "@/lib/auth/token-storage";
import { env, isCognitoConfigured } from "@/lib/config/env";
import {
  AuthError,
  type AuthService,
  type AuthSession,
  type AuthTokens,
  type ConfirmSignUpInput,
  type ResendConfirmationInput,
  type SignInInput,
  type SignUpInput,
  type SignUpResult,
} from "@/types";

let cachedPool: CognitoUserPool | null = null;

function getUserPool(): CognitoUserPool {
  if (typeof window === "undefined") {
    throw new AuthError(
      "BrowserOnly",
      "Xác thực Cognito chỉ chạy trên trình duyệt.",
    );
  }

  if (!isCognitoConfigured()) {
    throw new AuthError(
      "CognitoNotConfigured",
      "Chưa cấu hình Amazon Cognito (NEXT_PUBLIC_COGNITO_USER_POOL_ID / NEXT_PUBLIC_COGNITO_APP_CLIENT_ID).",
    );
  }

  if (!cachedPool) {
    cachedPool = new CognitoUserPool({
      UserPoolId: env.cognitoUserPoolId,
      ClientId: env.cognitoAppClientId,
    });
  }

  return cachedPool;
}

function mapCognitoError(error: unknown): AuthError {
  if (error instanceof AuthError) {
    return error;
  }

  const errObj = error as { code?: string; name?: string; message?: string };
  const code = errObj?.code || errObj?.name || "UnknownAuthError";

  switch (code) {
    case "NotAuthorizedException":
      return new AuthError(code, "Email hoặc mật khẩu không chính xác.");
    case "UserNotFoundException":
      return new AuthError(code, "Tài khoản không tồn tại.");
    case "UserNotConfirmedException":
      return new AuthError(
        code,
        "Tài khoản chưa được xác nhận email. Vui lòng nhập mã xác nhận.",
      );
    case "UsernameExistsException":
      return new AuthError(code, "Email này đã được đăng ký.");
    case "InvalidPasswordException":
      return new AuthError(
        code,
        "Mật khẩu chưa đáp ứng chính sách bảo mật: tối thiểu 8 ký tự, gồm chữ thường, chữ hoa, chữ số và ký tự đặc biệt.",
      );
    case "InvalidParameterException":
      return new AuthError(code, "Thông tin đầu vào không hợp lệ.");
    case "CodeMismatchException":
      return new AuthError(code, "Mã xác nhận không đúng.");
    case "ExpiredCodeException":
      return new AuthError(
        code,
        "Mã xác nhận đã hết hạn. Vui lòng yêu cầu gửi lại mã mới.",
      );
    case "LimitExceededException":
    case "TooManyRequestsException":
      return new AuthError(
        code,
        "Bạn đã thử quá nhiều lần. Vui lòng đợi một chút rồi thử lại.",
      );
    case "NetworkError":
      return new AuthError(
        code,
        "Không thể kết nối tới máy chủ xác thực. Vui lòng kiểm tra mạng và thử lại.",
      );
    case "ResourceNotFoundException":
    case "InternalErrorException":
      return new AuthError(
        code,
        "Hệ thống xác thực tạm thời gặp sự cố. Vui lòng thử lại sau.",
      );
    default:
      return new AuthError(
        code,
        "Không thể xác thực lúc này. Vui lòng thử lại sau.",
      );
  }
}

function mapCognitoSession(
  session: CognitoUserSession,
  fallbackEmail?: string,
): AuthSession {
  const accessToken = session.getAccessToken();
  const idToken = session.getIdToken();
  const refreshToken = session.getRefreshToken()?.getToken();
  const payload = idToken.decodePayload() as Record<string, unknown>;

  const sub =
    typeof payload.sub === "string"
      ? payload.sub
      : accessToken.decodePayload().sub || "";
  const email =
    typeof payload.email === "string"
      ? payload.email
      : fallbackEmail ||
        (typeof payload["cognito:username"] === "string"
          ? payload["cognito:username"]
          : "");

  const tokens: AuthTokens = {
    accessToken: accessToken.getJwtToken(),
    idToken: idToken.getJwtToken(),
    refreshToken,
    expiresAt: accessToken.getExpiration() * 1000,
  };

  setAuthTokens(tokens);

  return {
    user: { sub, email },
    tokens,
  };
}

function getCognitoUser(email: string): CognitoUser {
  return new CognitoUser({
    Username: email.trim().toLowerCase(),
    Pool: getUserPool(),
  });
}

export const cognitoAuthService: AuthService = {
  async getSession(): Promise<AuthSession | null> {
    if (typeof window === "undefined" || !isCognitoConfigured()) {
      return null;
    }

    const user = getUserPool().getCurrentUser();
    if (!user) {
      clearAuthTokens();
      return null;
    }

    return new Promise((resolve) => {
      user.getSession((err: Error | null, session: CognitoUserSession | null) => {
        if (err || !session || !session.isValid()) {
          clearAuthTokens();
          resolve(null);
          return;
        }
        resolve(mapCognitoSession(session, user.getUsername()));
      });
    });
  },

  async getAccessToken(): Promise<string | null> {
    const session = await this.getSession();
    return session?.tokens.accessToken ?? null;
  },

  async signIn({ email, password }: SignInInput): Promise<AuthSession> {
    const normalizedEmail = email.trim().toLowerCase();
    const cognitoUser = getCognitoUser(normalizedEmail);
    const authDetails = new AuthenticationDetails({
      Username: normalizedEmail,
      Password: password,
    });

    return new Promise((resolve, reject) => {
      cognitoUser.authenticateUser(authDetails, {
        onSuccess: (session) => {
          resolve(mapCognitoSession(session, normalizedEmail));
        },
        onFailure: (err) => {
          reject(mapCognitoError(err));
        },
        newPasswordRequired: () => {
          reject(
            new AuthError(
              "NewPasswordRequired",
              "Tài khoản cần đặt lại mật khẩu mới trước khi đăng nhập.",
            ),
          );
        },
      });
    });
  },

  async signUp({ email, password }: SignUpInput): Promise<SignUpResult> {
    const normalizedEmail = email.trim().toLowerCase();
    const pool = getUserPool();
    const attributes = [
      new CognitoUserAttribute({ Name: "email", Value: normalizedEmail }),
    ];

    return new Promise((resolve, reject) => {
      pool.signUp(normalizedEmail, password, attributes, [], (err, result) => {
        if (err || !result) {
          reject(mapCognitoError(err));
          return;
        }
        resolve({
          userSub: result.userSub,
          userConfirmed: result.userConfirmed,
        });
      });
    });
  },

  async confirmSignUp({ email, code }: ConfirmSignUpInput): Promise<void> {
    const cognitoUser = getCognitoUser(email);

    return new Promise((resolve, reject) => {
      cognitoUser.confirmRegistration(code.trim(), true, (err) => {
        if (err) {
          reject(mapCognitoError(err));
          return;
        }
        resolve();
      });
    });
  },

  async resendConfirmationCode({
    email,
  }: ResendConfirmationInput): Promise<void> {
    const cognitoUser = getCognitoUser(email);

    return new Promise((resolve, reject) => {
      cognitoUser.resendConfirmationCode((err) => {
        if (err) {
          reject(mapCognitoError(err));
          return;
        }
        resolve();
      });
    });
  },

  async signOut(): Promise<void> {
    if (typeof window === "undefined") {
      return;
    }

    clearAuthTokens();

    if (!isCognitoConfigured()) {
      return;
    }

    const user = getUserPool().getCurrentUser();
    if (!user) {
      return;
    }

    await new Promise<void>((resolve) => {
      user.signOut(() => resolve());
    });
  },
};
