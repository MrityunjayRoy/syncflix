import type {
  MediaType,
  PlayerSettings,
  WatchHistoryItem,
  WatchlistItem,
} from "./types";

const WATCHLIST_KEY = "syncflix_watchlist_v1";
const HISTORY_KEY = "syncflix_history_v1";
const PLAYER_SETTINGS_KEY = "syncflix_player_settings_v1";

export const DEFAULT_PLAYER_SETTINGS: PlayerSettings = {
  volume: 1,
  muted: false,
  playbackRate: 1,
  loop: false,
  subSize: "md",
  subBg: "box",
};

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

export function getWatchProgress(
  id: number,
  mediaType: MediaType,
  season?: number,
  episode?: number
): WatchHistoryItem | null {
  if (typeof window === "undefined") return null;
  const item = getWatchHistory().find(
    (h) => h.id === id && h.mediaType === mediaType
  );
  if (!item) return null;
  if (mediaType === "tv") {
    if (season !== undefined && item.season !== season) return null;
    if (episode !== undefined && item.episode !== episode) return null;
  }
  return item;
}

export function getPlayerSettings(): PlayerSettings {
  if (typeof window === "undefined") return DEFAULT_PLAYER_SETTINGS;
  const parsed = safeParse<Partial<PlayerSettings>>(
    window.localStorage.getItem(PLAYER_SETTINGS_KEY),
    {}
  );
  const volume =
    typeof parsed.volume === "number" &&
    Number.isFinite(parsed.volume) &&
    parsed.volume >= 0 &&
    parsed.volume <= 1
      ? parsed.volume
      : DEFAULT_PLAYER_SETTINGS.volume;
  const playbackRate =
    typeof parsed.playbackRate === "number" &&
    Number.isFinite(parsed.playbackRate) &&
    parsed.playbackRate > 0 &&
    parsed.playbackRate <= 4
      ? parsed.playbackRate
      : DEFAULT_PLAYER_SETTINGS.playbackRate;
  const subSize =
    parsed.subSize === "sm" ||
    parsed.subSize === "md" ||
    parsed.subSize === "lg"
      ? parsed.subSize
      : DEFAULT_PLAYER_SETTINGS.subSize;
  const subBg =
    parsed.subBg === "shadow" ||
    parsed.subBg === "box" ||
    parsed.subBg === "opaque"
      ? parsed.subBg
      : DEFAULT_PLAYER_SETTINGS.subBg;

  return {
    volume,
    muted:
      typeof parsed.muted === "boolean"
        ? parsed.muted
        : DEFAULT_PLAYER_SETTINGS.muted,
    playbackRate,
    loop:
      typeof parsed.loop === "boolean"
        ? parsed.loop
        : DEFAULT_PLAYER_SETTINGS.loop,
    subSize,
    subBg,
  };
}

export function savePlayerSettings(
  patch: Partial<PlayerSettings>
): PlayerSettings {
  const next: PlayerSettings = {
    ...getPlayerSettings(),
    ...patch,
  };
  if (typeof window !== "undefined") {
    window.localStorage.setItem(PLAYER_SETTINGS_KEY, JSON.stringify(next));
    window.dispatchEvent(new Event("syncflix:storage"));
  }
  return next;
}

export function removeWatchHistory(id: number, mediaType: MediaType): void {
  if (typeof window === "undefined") return;
  const next = getWatchHistory().filter(
    (h) => !(h.id === id && h.mediaType === mediaType)
  );
  window.localStorage.setItem(HISTORY_KEY, JSON.stringify(next));
  window.dispatchEvent(new Event("syncflix:storage"));
}
