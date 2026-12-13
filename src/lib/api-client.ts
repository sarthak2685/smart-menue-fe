// One fetch wrapper for the whole app. Requests go to same-origin /api, which
// Next proxies to the NestJS API, so the httpOnly auth cookies ride along and
// no token is ever readable from JavaScript.

export class ApiError extends Error {
  readonly status: number;
  readonly details: string[];

  constructor(status: number, message: string, details: string[] = []) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.details = details;
  }

  get isUnauthorized() {
    return this.status === 401;
  }
  get isForbidden() {
    return this.status === 403;
  }
  get isNotFound() {
    return this.status === 404;
  }
}

type Json = Record<string, unknown> | unknown[] | string | number | boolean | null;

interface RequestOptions {
  method?: "GET" | "POST" | "PATCH" | "PUT" | "DELETE";
  body?: unknown;
  query?: Record<string, string | number | undefined | null>;
  /** Try a token refresh on 401 and retry once. Off for auth and guest calls. */
  refresh?: boolean;
  signal?: AbortSignal;
  as?: "json" | "text" | "blob";
}

const NO_REFRESH = ["/auth/login", "/auth/signup", "/auth/select", "/auth/refresh", "/auth/logout"];

const listeners = new Set<() => void>();
/** Subscribe to "the session could not be refreshed" — the user must sign in again. */
export function onSessionExpired(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

let refreshing: Promise<boolean> | null = null;
function refreshSession(): Promise<boolean> {
  refreshing ??= fetch("/api/auth/refresh", { method: "POST", credentials: "include" })
    .then((res) => res.ok)
    .catch(() => false)
    .finally(() => {
      // Let concurrent 401s share this attempt, then allow a fresh one later.
      setTimeout(() => (refreshing = null), 0);
    });
  return refreshing;
}

function buildUrl(path: string, query?: RequestOptions["query"]) {
  const url = `/api${path}`;
  if (!query) return url;
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    if (value !== undefined && value !== null && value !== "") params.set(key, String(value));
  }
  const qs = params.toString();
  return qs ? `${url}?${qs}` : url;
}

async function toError(res: Response): Promise<ApiError> {
  let message = defaultMessage(res.status);
  let details: string[] = [];
  try {
    const data = (await res.json()) as { message?: string | string[] };
    if (Array.isArray(data.message)) {
      details = data.message;
      message = humanizeValidation(data.message[0] ?? message);
    } else if (typeof data.message === "string" && data.message) {
      // Nest's generic exception names are not useful to a person.
      if (!/^(Unauthorized|Forbidden|Not Found|Bad Request|Conflict|Internal server error)$/i.test(data.message)) {
        message = data.message;
      }
    }
  } catch {
    // Non-JSON error body; keep the default message.
  }
  return new ApiError(res.status, message, details);
}

function humanizeValidation(text: string) {
  return text.charAt(0).toUpperCase() + text.slice(1);
}

function defaultMessage(status: number) {
  switch (status) {
    case 400:
      return "Check the highlighted details and try again.";
    case 401:
      return "Your session has ended. Sign in again.";
    case 403:
      return "Your role doesn't allow this action.";
    case 404:
      return "That record no longer exists.";
    case 409:
      return "Someone else changed this just now. Refresh and try again.";
    case 429:
      return "Too many attempts. Wait a minute and try again.";
    default:
      return status >= 500 ? "The server hit a problem. Try again in a moment." : "Request failed.";
  }
}

export async function api<T = Json>(path: string, options: RequestOptions = {}): Promise<T> {
  const { method = "GET", body, query, signal, as = "json" } = options;
  const allowRefresh = options.refresh ?? !NO_REFRESH.some((p) => path.startsWith(p));

  const send = () =>
    fetch(buildUrl(path, query), {
      method,
      credentials: "include",
      signal,
      headers: body !== undefined ? { "Content-Type": "application/json" } : undefined,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });

  let res: Response;
  try {
    res = await send();
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError") throw error;
    throw new ApiError(0, "Can't reach Smart Menu. Check your connection.");
  }

  if (res.status === 401 && allowRefresh) {
    if (await refreshSession()) {
      res = await send();
    }
    if (res.status === 401) {
      listeners.forEach((fn) => fn());
    }
  }

  if (!res.ok) throw await toError(res);
  if (res.status === 204) return undefined as T;
  if (as === "text") return (await res.text()) as T;
  if (as === "blob") return (await res.blob()) as T;
  const text = await res.text();
  return (text ? JSON.parse(text) : undefined) as T;
}

/** Download a file the API returns (PDF, CSV) using the session cookies. */
export async function downloadFile(path: string, filename: string, query?: RequestOptions["query"]) {
  const blob = await api<Blob>(path, { as: "blob", query });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** Message suitable for a toast, from anything thrown. */
export function errorMessage(error: unknown, fallback = "Something went wrong. Try again.") {
  if (error instanceof ApiError) return error.message;
  if (error instanceof Error && error.message) return error.message;
  return fallback;
}

export function idempotencyKey() {
  return typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(36).slice(2, 12)}`;
}
