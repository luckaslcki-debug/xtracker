export type ErrorCode = "NOT_FOUND" | "PRIVATE" | "RATE_LIMITED" | "UNAVAILABLE" | "NOT_CONFIGURED" | "INVALID";

export class ProviderError extends Error {
  readonly code: ErrorCode;
  constructor(code: ErrorCode, message: string) {
    super(message);
    this.name = "ProviderError";
    this.code = code;
  }
}

export const HTTP_STATUS: Record<ErrorCode, number> = {
  NOT_FOUND: 404,
  PRIVATE: 403,
  RATE_LIMITED: 429,
  UNAVAILABLE: 502,
  NOT_CONFIGURED: 503,
  INVALID: 400,
};
