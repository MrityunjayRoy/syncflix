"use client";

import * as React from "react";
import {
  DEFAULT_M3_MODE,
  DEFAULT_M3_SEED,
  DEFAULT_M3_WAVE,
  M3_MODE_STORAGE_KEY,
  M3_SEED_PRESETS,
  M3_SEED_STORAGE_KEY,
  M3_WAVE_STORAGE_KEY,
  isValidMode,
  isValidSeed,
  type M3ColorMode,
  type M3SeedId,
} from "@/lib/theme";

const THEME_EVENT = "syncflix:m3-theme";

interface M3ThemeContextValue {
  seed: M3SeedId;
  mode: M3ColorMode;
  waveEnabled: boolean;
  setSeed: (seed: M3SeedId) => void;
  setMode: (mode: M3ColorMode) => void;
  setWaveEnabled: (enabled: boolean) => void;
  toggleMode: () => void;
}

const M3ThemeContext = React.createContext<M3ThemeContextValue>({
  seed: DEFAULT_M3_SEED,
  mode: DEFAULT_M3_MODE,
  waveEnabled: DEFAULT_M3_WAVE,
  setSeed: () => {},
  setMode: () => {},
  setWaveEnabled: () => {},
  toggleMode: () => {},
});

function subscribeTheme(callback: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  window.addEventListener(THEME_EVENT, callback);
  window.addEventListener("storage", callback);
  return () => {
    window.removeEventListener(THEME_EVENT, callback);
    window.removeEventListener("storage", callback);
  };
}

function getSeedSnapshot(): M3SeedId {
  if (typeof window === "undefined") return DEFAULT_M3_SEED;
  try {
    const raw = window.localStorage.getItem(M3_SEED_STORAGE_KEY);
    return isValidSeed(raw) ? raw : DEFAULT_M3_SEED;
  } catch {
    return DEFAULT_M3_SEED;
  }
}

function getModeSnapshot(): M3ColorMode {
  if (typeof window === "undefined") return DEFAULT_M3_MODE;
  try {
    const raw = window.localStorage.getItem(M3_MODE_STORAGE_KEY);
    return isValidMode(raw) ? raw : DEFAULT_M3_MODE;
  } catch {
    return DEFAULT_M3_MODE;
  }
}

function getWaveSnapshot(): boolean {
  if (typeof window === "undefined") return DEFAULT_M3_WAVE;
  try {
    const raw = window.localStorage.getItem(M3_WAVE_STORAGE_KEY);
    if (raw === "off") return false;
    if (raw === "on") return true;
    return DEFAULT_M3_WAVE;
  } catch {
    return DEFAULT_M3_WAVE;
  }
}

function applyThemeToDocument(
  seed: M3SeedId,
  mode: M3ColorMode,
  waveEnabled: boolean
) {
  if (typeof document === "undefined") return;
  const root = document.documentElement;
  root.setAttribute("data-m3-seed", seed);
  root.setAttribute("data-m3-wave", waveEnabled ? "on" : "off");
  if (mode === "light") {
    root.classList.remove("dark");
    root.classList.add("light");
    root.style.colorScheme = "light";
  } else {
    root.classList.remove("light");
    root.classList.add("dark");
    root.style.colorScheme = "dark";
  }

  const preset = M3_SEED_PRESETS.find((p) => p.id === seed);
  if (preset) {
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) {
      meta.setAttribute(
        "content",
        mode === "light" ? preset.themeColorLight : preset.themeColorDark
      );
    }
  }
}

export function setWavePreference(enabled: boolean) {
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(
        M3_WAVE_STORAGE_KEY,
        enabled ? "on" : "off"
      );
    } catch {
      // ignore storage errors
    }
    document.documentElement.setAttribute(
      "data-m3-wave",
      enabled ? "on" : "off"
    );
    window.dispatchEvent(new Event(THEME_EVENT));
  }
}

export function M3ThemeProvider({ children }: { children: React.ReactNode }) {
  const seed = React.useSyncExternalStore(
    subscribeTheme,
    getSeedSnapshot,
    () => DEFAULT_M3_SEED
  );
  const mode = React.useSyncExternalStore(
    subscribeTheme,
    getModeSnapshot,
    () => DEFAULT_M3_MODE
  );
  const waveEnabled = React.useSyncExternalStore(
    subscribeTheme,
    getWaveSnapshot,
    () => DEFAULT_M3_WAVE
  );

  React.useEffect(() => {
    applyThemeToDocument(seed, mode, waveEnabled);
  }, [seed, mode, waveEnabled]);

  const setSeed = React.useCallback(
    (nextSeed: M3SeedId) => {
      try {
        window.localStorage.setItem(M3_SEED_STORAGE_KEY, nextSeed);
      } catch {
        // ignore storage errors
      }
      applyThemeToDocument(nextSeed, mode, waveEnabled);
      window.dispatchEvent(new Event(THEME_EVENT));
    },
    [mode, waveEnabled]
  );

  const setMode = React.useCallback(
    (nextMode: M3ColorMode) => {
      try {
        window.localStorage.setItem(M3_MODE_STORAGE_KEY, nextMode);
      } catch {
        // ignore storage errors
      }
      applyThemeToDocument(seed, nextMode, waveEnabled);
      window.dispatchEvent(new Event(THEME_EVENT));
    },
    [seed, waveEnabled]
  );

  const setWaveEnabled = React.useCallback(
    (enabled: boolean) => {
      try {
        window.localStorage.setItem(
          M3_WAVE_STORAGE_KEY,
          enabled ? "on" : "off"
        );
      } catch {
        // ignore storage errors
      }
      applyThemeToDocument(seed, mode, enabled);
      window.dispatchEvent(new Event(THEME_EVENT));
    },
    [seed, mode]
  );

  const toggleMode = React.useCallback(() => {
    setMode(mode === "dark" ? "light" : "dark");
  }, [mode, setMode]);

  const value = React.useMemo(
    () => ({
      seed,
      mode,
      waveEnabled,
      setSeed,
      setMode,
      setWaveEnabled,
      toggleMode,
    }),
    [seed, mode, waveEnabled, setSeed, setMode, setWaveEnabled, toggleMode]
  );

  return (
    <M3ThemeContext.Provider value={value}>{children}</M3ThemeContext.Provider>
  );
}

export function useM3Theme() {
  return React.useContext(M3ThemeContext);
}
