import type { MediaType, WatchHistoryItem, WatchlistItem } from "./types";

const WATCHLIST_KEY = "syncflix_watchlist_v1";
const HISTORY_KEY = "syncflix_history_v1";

export function subscribeStorage(callback: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  window.addEventListener("syncflix:storage", callback);
  window.addEventListener("storage", callback);
  return () => {
    window.removeEventListener("syncflix:storage", callback);
    window.removeEventListener("storage", callback);
  };
}

function safeParse<T>(raw: string | null, fallback: T): T {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function getWatchlist(): WatchlistItem[] {
  if (typeof window === "undefined") return [];
  return safeParse<WatchlistItem[]>(
    window.localStorage.getItem(WATCHLIST_KEY),
    []
  );
}

export function isInWatchlist(id: number, mediaType: MediaType): boolean {
  return getWatchlist().some(
    (item) => item.id === id && item.mediaType === mediaType
  );
}

export function toggleWatchlist(item: Omit<WatchlistItem, "addedAt">): boolean {
  if (typeof window === "undefined") return false;
  const current = getWatchlist();
  const exists = current.some(
    (w) => w.id === item.id && w.mediaType === item.mediaType
  );
  const next = exists
    ? current.filter(
        (w) => !(w.id === item.id && w.mediaType === item.mediaType)
      )
    : [{ ...item, addedAt: Date.now() }, ...current];

  window.localStorage.setItem(WATCHLIST_KEY, JSON.stringify(next));
  window.dispatchEvent(new Event("syncflix:storage"));
  return !exists;
}

export function getWatchHistory(): WatchHistoryItem[] {
  if (typeof window === "undefined") return [];
  return safeParse<WatchHistoryItem[]>(
    window.localStorage.getItem(HISTORY_KEY),
    []
  ).sort((a, b) => b.updatedAt - a.updatedAt);
}

export function saveWatchProgress(
  entry: Omit<WatchHistoryItem, "updatedAt">
): void {
  if (typeof window === "undefined") return;
  const current = getWatchHistory().filter(
    (h) => !(h.id === entry.id && h.mediaType === entry.mediaType)
  );
  const next = [{ ...entry, updatedAt: Date.now() }, ...current].slice(0, 24);
  window.localStorage.setItem(HISTORY_KEY, JSON.stringify(next));
  window.dispatchEvent(new Event("syncflix:storage"));
}

export function removeWatchHistory(id: number, mediaType: MediaType): void {
  if (typeof window === "undefined") return;
  const next = getWatchHistory().filter(
    (h) => !(h.id === id && h.mediaType === mediaType)
  );
  window.localStorage.setItem(HISTORY_KEY, JSON.stringify(next));
  window.dispatchEvent(new Event("syncflix:storage"));
}
