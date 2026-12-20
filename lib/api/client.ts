import type { ApiResponse } from "@/types";

export const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_BASE_URL?.replace(/\/+$/, "") || "/api";

export class ApiClientError extends Error {
  status: number;
  code: string;
  details?: Record<string, unknown>;

  constructor(
    status: number,
    code: string,
    message: string,
    details?: Record<string, unknown>
  ) {
    super(message);
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

export function buildQueryString(
  params: Record<string, string | number | boolean | string[] | undefined | null>
): string {
  const sp = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === null || value === "") continue;
    if (Array.isArray(value)) {
      if (value.length > 0) {
        sp.set(key, value.join(","));
      }
      continue;
    }
    sp.set(key, String(value));
  }
  const qs = sp.toString();
  return qs ? `?${qs}` : "";
}

export async function apiFetchWithMeta<T>(
  path: string,
  init?: RequestInit
): Promise<{ data: T; meta: ApiResponse<T>["meta"] }> {
  const url = path.startsWith("http")
    ? path
    : `${API_BASE_URL}${path.startsWith("/") ? path : `/${path}`}`;

  const headers = new Headers(init?.headers);
  if (init?.body && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }

  const response = await fetch(url, {
    ...init,
    credentials: "include",
    headers,
  });

  const payload = (await response.json().catch(() => null)) as ApiResponse<T> | null;

  if (!response.ok || !payload || payload.error || payload.data === null) {
    const err = payload?.error;
    throw new ApiClientError(
      response.status,
      err?.code ?? "REQUEST_FAILED",
      err?.message ?? `Request failed (${response.status})`,
      err?.details
    );
  }

  return {
    data: payload.data,
    meta: payload.meta,
  };
}

export async function apiFetch<T>(
  path: string,
  init?: RequestInit
): Promise<T> {
  const { data } = await apiFetchWithMeta<T>(path, init);
  return data;
}

const HOLDER_STORAGE_KEY = "oncenepal_tab_holder_id";

export function getClientTabHolderId(): string {
  if (typeof window === "undefined") return "server-holder";
  try {
    const existing = window.sessionStorage.getItem(HOLDER_STORAGE_KEY);
    if (existing) return existing;
    const generated =
      typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
        ? `tab-${crypto.randomUUID()}`
        : `tab-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
    window.sessionStorage.setItem(HOLDER_STORAGE_KEY, generated);
    return generated;
  } catch {
    return `tab-fallback-${Date.now()}`;
  }
}
