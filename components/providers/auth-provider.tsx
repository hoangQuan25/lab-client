"use client";

import {
  createContext,
  useCallback,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { authService } from "@/lib/auth/auth-service";
import { env, isCognitoConfigured, type AuthMode } from "@/lib/config/env";
import type {
  AuthSession,
  AuthStatus,
  AuthUser,
  ConfirmSignUpInput,
  ResendConfirmationInput,
  SignInInput,
  SignUpInput,
  SignUpResult,
} from "@/types";

export interface AuthContextValue {
  status: AuthStatus;
  user: AuthUser | null;
  authMode: AuthMode;
  isConfigured: boolean;
  signIn: (input: SignInInput) => Promise<AuthSession>;
  signUp: (input: SignUpInput) => Promise<SignUpResult>;
  confirmSignUp: (input: ConfirmSignUpInput) => Promise<void>;
  resendConfirmationCode: (input: ResendConfirmationInput) => Promise<void>;
  signOut: () => Promise<void>;
  refreshSession: () => Promise<AuthSession | null>;
}

export const AuthContext = createContext<AuthContextValue | null>(null);

interface AuthProviderProps {
  children: ReactNode;
}

export function AuthProvider({ children }: AuthProviderProps) {
  const [status, setStatus] = useState<AuthStatus>("loading");
  const [user, setUser] = useState<AuthUser | null>(null);

  const isConfigured = env.authMode === "mock" || isCognitoConfigured();

  const refreshSession = useCallback(async (): Promise<AuthSession | null> => {
    const session = await authService.getSession();
    if (session) {
      setUser(session.user);
      setStatus("authenticated");
      return session;
    }

    setUser(null);
    setStatus("unauthenticated");
    return null;
  }, []);

  useEffect(() => {
    let active = true;

    authService
      .getSession()
      .then((session) => {
        if (!active) return;
        if (session) {
          setUser(session.user);
          setStatus("authenticated");
        } else {
          setUser(null);
          setStatus("unauthenticated");
        }
      })
      .catch(() => {
        if (!active) return;
        setUser(null);
        setStatus("unauthenticated");
      });

    return () => {
      active = false;
    };
  }, []);

  const signIn = useCallback(async (input: SignInInput) => {
    const session = await authService.signIn(input);
    setUser(session.user);
    setStatus("authenticated");
    return session;
  }, []);

  const signUp = useCallback(async (input: SignUpInput) => {
    return authService.signUp(input);
  }, []);

  const confirmSignUp = useCallback(async (input: ConfirmSignUpInput) => {
    await authService.confirmSignUp(input);
  }, []);

  const resendConfirmationCode = useCallback(
    async (input: ResendConfirmationInput) => {
      await authService.resendConfirmationCode(input);
    },
    [],
  );

  const signOut = useCallback(async () => {
    await authService.signOut();
    setUser(null);
    setStatus("unauthenticated");
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      status,
      user,
      authMode: env.authMode,
      isConfigured,
      signIn,
      signUp,
      confirmSignUp,
      resendConfirmationCode,
      signOut,
      refreshSession,
    }),
    [
      status,
      user,
      isConfigured,
      signIn,
      signUp,
      confirmSignUp,
      resendConfirmationCode,
      signOut,
      refreshSession,
    ],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
