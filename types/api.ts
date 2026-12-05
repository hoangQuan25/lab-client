export interface ApiErrorResponse {
  status: number;
  error: string;
  message: string;
  timestamp: string;
  fieldErrors: Record<string, string> | null;
}

export class ApiError extends Error {
  readonly status: number;
  readonly error: string;
  readonly timestamp: string;
  readonly fieldErrors: Record<string, string> | null;

  constructor(payload: ApiErrorResponse) {
    super(payload.message || payload.error || "API request failed");
    this.name = "ApiError";
    this.status = payload.status;
    this.error = payload.error;
    this.timestamp = payload.timestamp;
    this.fieldErrors = payload.fieldErrors;
  }
}
