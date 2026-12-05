import { cognitoAuthService } from "@/lib/auth/cognito-auth-service";
import { mockAuthService } from "@/lib/auth/mock-auth-service";
import { env } from "@/lib/config/env";
import type { AuthService } from "@/types";

export const authService: AuthService =
  env.authMode === "mock" ? mockAuthService : cognitoAuthService;
