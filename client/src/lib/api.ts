import { authClient } from "./auth-client";
import { API_URL } from "./config";

export { API_URL };

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface ApiSuccess<T> {
  success: true;
  message: string;
  data: T;
  meta?: PaginationMeta;
}

export interface FieldIssue {
  field: string;
  message: string;
}

/** An error response from the Express API (or a network failure, status 0). */
export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly errors?: FieldIssue[],
  ) {
    super(message);
    this.name = "ApiError";
  }
}

// ---------------------------------------------------------------------------
// JWT for the Express API: fetched from Better Auth, cached until shortly
// before it expires, and shared between concurrent requests.
// ---------------------------------------------------------------------------
let cachedToken: { value: string; expiresAt: number } | null = null;
let pendingToken: Promise<string | null> | null = null;

const tokenExpiry = (token: string) => {
  try {
    const payload = JSON.parse(atob(token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/")));
    return typeof payload.exp === "number" ? payload.exp * 1000 : 0;
  } catch {
    return 0;
  }
};

async function getToken(forceRefresh = false): Promise<string | null> {
  if (!forceRefresh && cachedToken && cachedToken.expiresAt - 60_000 > Date.now()) {
    return cachedToken.value;
  }

  pendingToken ??= authClient
    .token()
    .then(({ data }) => {
      if (!data?.token) {
        cachedToken = null;
        return null;
      }
      cachedToken = { value: data.token, expiresAt: tokenExpiry(data.token) };
      return data.token;
    })
    .catch(() => null)
    .finally(() => {
      pendingToken = null;
    });

  return pendingToken;
}

/** Forget the cached token (call on sign-out). */
export const clearApiToken = () => {
  cachedToken = null;
};

type QueryValue = string | number | boolean | null | undefined;

export interface ApiOptions {
  method?: "GET" | "POST" | "PATCH" | "PUT" | "DELETE";
  body?: unknown;
  query?: Record<string, QueryValue>;
  /** Send the Better Auth JWT (default true). Public endpoints can skip it. */
  auth?: boolean;
  signal?: AbortSignal;
}

const buildUrl = (path: string, query?: ApiOptions["query"]) => {
  const url = new URL(`${API_URL}${path.startsWith("/") ? path : `/${path}`}`);
  for (const [key, value] of Object.entries(query ?? {})) {
    if (value !== undefined && value !== null && value !== "")
      url.searchParams.set(key, String(value));
  }
  return url.toString();
};

/** Call the Express API and return its `{ success, message, data, meta }` body. */
export async function api<T>(path: string, options: ApiOptions = {}): Promise<ApiSuccess<T>> {
  const { method = "GET", body, query, auth = true, signal } = options;
  const isFormData = typeof FormData !== "undefined" && body instanceof FormData;

  const send = async (forceRefresh: boolean) => {
    const headers: Record<string, string> = { Accept: "application/json" };
    if (body !== undefined && !isFormData) headers["Content-Type"] = "application/json";
    if (auth) {
      const token = await getToken(forceRefresh);
      if (token) headers.Authorization = `Bearer ${token}`;
    }
    return fetch(buildUrl(path, query), {
      method,
      headers,
      signal,
      body: body === undefined ? undefined : isFormData ? (body as FormData) : JSON.stringify(body),
    });
  };

  let response: Response;
  try {
    response = await send(false);
    // The cached token may have just expired or been revoked: refresh once.
    if (response.status === 401 && auth) response = await send(true);
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError") throw error;
    throw new ApiError("Cannot reach the server. Check your connection and try again.", 0);
  }

  const json = await response.json().catch(() => null);

  if (!response.ok || !json?.success) {
    throw new ApiError(
      json?.message ?? `Request failed (${response.status})`,
      response.status,
      json?.errors,
    );
  }

  return json as ApiSuccess<T>;
}

/** Turn any thrown value into a message that is safe to show in a toast. */
export const errorMessage = (
  error: unknown,
  fallback = "Something went wrong. Please try again.",
) => (error instanceof Error && error.message ? error.message : fallback);

/** A detail lookup that failed because the record is gone or the id in the URL is malformed. */
export const isNotFound = (error: unknown) =>
  error instanceof ApiError && (error.status === 404 || error.status === 400);
