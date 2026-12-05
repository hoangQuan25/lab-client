export type AuthMode = "cognito" | "mock";

const DEFAULT_API_BASE_URL = "http://localhost:8080";
const DEFAULT_AWS_REGION = "ap-northeast-1";

function normalizeBaseUrl(url: string): string {
  return url.trim().replace(/\/+$/, "");
}

function resolveAuthMode(rawMode: string | undefined): AuthMode {
  return rawMode?.trim().toLowerCase() === "mock" ? "mock" : "cognito";
}

// Next.js static export requires literal process.env.NEXT_PUBLIC_* access for build-time inlining.
export const env = {
  apiBaseUrl: normalizeBaseUrl(
    process.env.NEXT_PUBLIC_API_BASE_URL || DEFAULT_API_BASE_URL,
  ),
  authMode: resolveAuthMode(process.env.NEXT_PUBLIC_AUTH_MODE),
  awsRegion: (process.env.NEXT_PUBLIC_AWS_REGION || DEFAULT_AWS_REGION).trim(),
  cognitoUserPoolId: (
    process.env.NEXT_PUBLIC_COGNITO_USER_POOL_ID || ""
  ).trim(),
  cognitoAppClientId: (
    process.env.NEXT_PUBLIC_COGNITO_APP_CLIENT_ID || ""
  ).trim(),
} as const;

export function isCognitoConfigured(): boolean {
  return Boolean(
    env.awsRegion && env.cognitoUserPoolId && env.cognitoAppClientId,
  );
}
