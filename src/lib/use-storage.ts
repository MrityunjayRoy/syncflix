"use client";

import * as React from "react";
import {
  getWatchHistory,
  getWatchlist,
  isInWatchlist,
  subscribeStorage,
} from "./storage";
import type { MediaType, WatchHistoryItem, WatchlistItem } from "./types";

const EMPTY_WATCHLIST: WatchlistItem[] = [];
const EMPTY_HISTORY: WatchHistoryItem[] = [];

let cachedWatchlistRaw: string | null = null;
let cachedWatchlist: WatchlistItem[] = EMPTY_WATCHLIST;

function getWatchlistSnapshot(): WatchlistItem[] {
  if (typeof window === "undefined") return EMPTY_WATCHLIST;
  const raw = window.localStorage.getItem("syncflix_watchlist_v1");
  if (raw !== cachedWatchlistRaw) {
    cachedWatchlistRaw = raw;
    cachedWatchlist = getWatchlist();
  }
  return cachedWatchlist;
}

let cachedHistoryRaw: string | null = null;
let cachedHistory: WatchHistoryItem[] = EMPTY_HISTORY;

function getHistorySnapshot(): WatchHistoryItem[] {
  if (typeof window === "undefined") return EMPTY_HISTORY;
  const raw = window.localStorage.getItem("syncflix_history_v1");
  if (raw !== cachedHistoryRaw) {
    cachedHistoryRaw = raw;
    cachedHistory = getWatchHistory();
  }
  return cachedHistory;
}

export function useWatchlist(): WatchlistItem[] {
  return React.useSyncExternalStore(
    subscribeStorage,
    getWatchlistSnapshot,
    () => EMPTY_WATCHLIST
  );
}

export function useWatchHistory(): WatchHistoryItem[] {
  return React.useSyncExternalStore(
    subscribeStorage,
    getHistorySnapshot,
    () => EMPTY_HISTORY
  );
}

export function useIsInWatchlist(id: number, mediaType: MediaType): boolean {
  return React.useSyncExternalStore(
    subscribeStorage,
    () => isInWatchlist(id, mediaType),
    () => false
  );
}
