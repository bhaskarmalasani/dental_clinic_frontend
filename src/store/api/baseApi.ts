import {
  createApi,
  fetchBaseQuery,
  type BaseQueryFn,
  type FetchArgs,
  type FetchBaseQueryError,
} from "@reduxjs/toolkit/query/react";
import { API_BASE_URL } from "@/config/api";
import { AUTH_STORAGE_KEY } from "@/store/authStorage";
import type { ApiQueryError, ApiResponse } from "@/store/types";

const MULTIPART_ENDPOINTS = new Set(["uploadCaseAttachments", "uploadImage"]);

const rawBaseQuery = fetchBaseQuery({
  baseUrl: API_BASE_URL,
  prepareHeaders: (headers, { endpoint }) => {
    if (typeof window !== "undefined") {
      try {
        const raw = localStorage.getItem(AUTH_STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw) as {
            token?: string;
            user?: { lab?: number; name?: string };
          };
          if (parsed.token) headers.set("Authorization", `Bearer ${parsed.token}`);
          if (parsed.user?.lab != null) headers.set("X-Lab-Id", String(parsed.user.lab));
          if (endpoint === "uploadCaseAttachments" && parsed.user?.name) {
            headers.set("X-User-Name", parsed.user.name);
          }
        }
      } catch {
        /* ignore */
      }
    }

    if (!MULTIPART_ENDPOINTS.has(endpoint)) {
      headers.set("Content-Type", "application/json");
    }

    return headers;
  },
});

function errorMessage(data: unknown, status: number | string): string {
  if (typeof data === "object" && data !== null && "message" in data) {
    return String((data as { message: string }).message);
  }
  return `Request failed (${status})`;
}

const baseQuery: BaseQueryFn<string | FetchArgs, unknown, ApiQueryError> = async (
  args,
  api,
  extraOptions,
) => {
  const result = await rawBaseQuery(args, api, extraOptions);

  if (result.error) {
    const err = result.error as FetchBaseQueryError;
    return {
      error: {
        status: err.status,
        message: errorMessage(err.data, err.status),
      },
    };
  }

  const json = result.data as ApiResponse<unknown>;
  if (!json.status) {
    return {
      error: {
        status: "CUSTOM_ERROR",
        message: json.message || "Request failed",
      },
    };
  }

  return { data: json.data };
};

/** Root RTK Query API — feature endpoints are injected via `injectEndpoints`. */
export const baseApi = createApi({
  reducerPath: "api",
  baseQuery,
  tagTypes: ["Users", "Products", "Categories", "Dentists", "Settings", "Profile", "Cases", "Revenue", "Notifications", "Availability"],
  endpoints: () => ({}),
});
