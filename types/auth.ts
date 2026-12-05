export interface AuthUser {
  sub: string;
  email: string;
}

export interface AuthTokens {
  accessToken: string;
  idToken: string;
  refreshToken?: string;
  /** Epoch timestamp (milliseconds) when the access token expires. */
  expiresAt: number;
}

export type AuthStatus = "loading" | "authenticated" | "unauthenticated";

export interface AuthSession {
  user: AuthUser;
  tokens: AuthTokens;
}

export interface SignInInput {
  email: string;
  password: string;
}

export interface SignUpInput {
  email: string;
  password: string;
}

export interface SignUpResult {
  userSub?: string;
  userConfirmed: boolean;
}

export interface ConfirmSignUpInput {
  email: string;
  code: string;
}

export interface ResendConfirmationInput {
  email: string;
}

export class AuthError extends Error {
  readonly code: string;

  constructor(code: string, message: string) {
    super(message);
    this.name = "AuthError";
    this.code = code;
  }
}

export interface AuthService {
  getSession(): Promise<AuthSession | null>;
  getAccessToken(): Promise<string | null>;
  signIn(input: SignInInput): Promise<AuthSession>;
  signUp(input: SignUpInput): Promise<SignUpResult>;
  confirmSignUp(input: ConfirmSignUpInput): Promise<void>;
  resendConfirmationCode(input: ResendConfirmationInput): Promise<void>;
  signOut(): Promise<void>;
}
