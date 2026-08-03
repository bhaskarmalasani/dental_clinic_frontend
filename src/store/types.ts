export interface ApiResponse<T> {
  status: boolean;
  data: T;
  message: string;
}

export class ApiError extends Error {
  constructor(
    message: string,
    public readonly statusCode?: number,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

export type ApiQueryError = {
  status: number | string;
  message: string;
};

export function apiErrorFromUnknown(err: unknown): ApiError {
  if (err && typeof err === "object" && "message" in err) {
    const e = err as ApiQueryError;
    return new ApiError(e.message, typeof e.status === "number" ? e.status : undefined);
  }
  return new ApiError("Request failed");
}

export function apiErrorMessageFromUnknown(err: unknown): string {
  return apiErrorFromUnknown(err).message;
}

export function rtkQueryErrorMessage(error: unknown, fallback = "Request failed"): string {
  if (!error) return fallback;
  if (typeof error === "object" && "message" in error) return String((error as { message: unknown }).message);
  return fallback;
}
