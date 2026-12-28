import type { HealthResponse, SourceResponse } from "./types";

const DEFAULT_CORE_URL =
  process.env.NEXT_PUBLIC_CORE_URL?.replace(/\/+$/, "") ||
  (process.env.NODE_ENV === "development"
    ? "http://localhost:4000"
    : "https://syncflix-core.vercel.app");

const CORE_URL_STORAGE_KEY = "syncflix_core_url";

export function getCoreBaseUrl(): string {
  if (typeof window !== "undefined") {
    const custom = window.localStorage.getItem(CORE_URL_STORAGE_KEY);
    if (custom && custom.trim().length > 0) {
      return custom.trim().replace(/\/+$/, "");
    }
  }
  return DEFAULT_CORE_URL;
}

export function setCoreBaseUrl(url: string): void {
  if (typeof window === "undefined") return;
  const cleaned = url.trim().replace(/\/+$/, "");
  if (!cleaned || cleaned === DEFAULT_CORE_URL) {
    window.localStorage.removeItem(CORE_URL_STORAGE_KEY);
  } else {
    window.localStorage.setItem(CORE_URL_STORAGE_KEY, cleaned);
  }
}

export async function fetchCoreHealth(
  signal?: AbortSignal
): Promise<HealthResponse> {
  const res = await fetch(`${getCoreBaseUrl()}/v1/health`, {
    signal,
    cache: "no-store",
  });
  if (!res.ok) {
    throw new Error(`Stream server health check failed (${res.status})`);
  }
  return res.json();
}

export async function fetchMovieSources(
  tmdbId: string | number,
  signal?: AbortSignal
): Promise<SourceResponse> {
  const res = await fetch(`${getCoreBaseUrl()}/v1/movies/${tmdbId}`, {
    signal,
    cache: "no-store",
  });
  if (!res.ok) {
    const body = await res.json().catch(() => null);
    throw new Error(
      body?.error?.message || `Failed to resolve movie sources (${res.status})`
    );
  }
  return res.json();
}

export async function fetchTvEpisodeSources(
  tmdbId: string | number,
  season: number,
  episode: number,
  signal?: AbortSignal
): Promise<SourceResponse> {
  const res = await fetch(
    `${getCoreBaseUrl()}/v1/tv/${tmdbId}/seasons/${season}/episodes/${episode}`,
    {
      signal,
      cache: "no-store",
    }
  );
  if (!res.ok) {
    const body = await res.json().catch(() => null);
    throw new Error(
      body?.error?.message ||
        `Failed to resolve episode S${season}E${episode} sources (${res.status})`
    );
  }
  return res.json();
}

export async function refreshCoreSource(responseId: string): Promise<void> {
  const res = await fetch(
    `${getCoreBaseUrl()}/v1/refresh/${encodeURIComponent(responseId)}`,
    { cache: "no-store" }
  );
  if (!res.ok) {
    throw new Error(`Failed to refresh sources (${res.status})`);
  }
}
