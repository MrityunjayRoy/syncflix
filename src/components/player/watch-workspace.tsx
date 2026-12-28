"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowLeft,
  Captions,
  Check,
  ChevronDown,
  RefreshCw,
  Server,
  Sparkles,
} from "lucide-react";
import type {
  Episode,
  MediaType,
  SeasonSummary,
  Source,
  SourceResponse,
} from "@/lib/types";
import {
  fetchMovieSources,
  fetchTvEpisodeSources,
  refreshCoreSource,
} from "@/lib/omss";
import { PlaybackAnalytics } from "@/lib/streaming/analytics";
import { getDeviceProfile } from "@/lib/streaming/device-profile";
import {
  probeAlternatives,
  recordPlaybackFailure,
  recordPlaybackSuccess,
  recordRebuffer,
  recordSegmentSpeed,
} from "@/lib/streaming/health-monitor";
import { normalizeSources } from "@/lib/streaming/source-normalizer";
import { selectBestSource } from "@/lib/streaming/source-scorer";
import { prepareWarmStandby } from "@/lib/streaming/warm-standby";
import type { ErrorCategory, NormalizedSource } from "@/lib/streaming/types";
import { getWatchProgress, saveWatchProgress } from "@/lib/storage";
import { VideoPlayer } from "./video-player";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";

interface WatchWorkspaceProps {
  tmdbId: number;
  mediaType: MediaType;
  title: string;
  posterPath: string | null;
  backdropPath: string | null;
  backdropUrl: string | null;
  season?: number;
  episode?: number;
  seasons?: SeasonSummary[];
}

export function WatchWorkspace({
  tmdbId,
  mediaType,
  title,
  posterPath,
  backdropPath,
  backdropUrl,
  season = 1,
  episode = 1,
  seasons = [],
}: WatchWorkspaceProps) {
  const router = useRouter();
  const [data, setData] = React.useState<SourceResponse | null>(null);
  const [normalizedSources, setNormalizedSources] = React.useState<
    NormalizedSource[]
  >([]);
  const [selectedSource, setSelectedSource] = React.useState<Source | null>(
    null
  );
  const [activeSourceId, setActiveSourceId] = React.useState<string | null>(
    null
  );
  const [switching, setSwitching] = React.useState(false);
  const analyticsRef = React.useRef<PlaybackAnalytics>(new PlaybackAnalytics());
  const failedAttemptIdsRef = React.useRef<Set<string>>(new Set());
  const switchStartRef = React.useRef<number>(0);
  const [activeSubIdx, setActiveSubIdx] = React.useState<number>(-1);
  const [openProviders, setOpenProviders] = React.useState<
    Record<string, boolean>
  >({});
  const [selectedSubLang, setSelectedSubLang] = React.useState<string | null>(
    null
  );
  const [langDropdownOpen, setLangDropdownOpen] =
    React.useState<boolean>(false);
  const [subDropdownOpen, setSubDropdownOpen] = React.useState<boolean>(true);
  const [loading, setLoading] = React.useState(true);
  const [refreshing, setRefreshing] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [streamWarning, setStreamWarning] = React.useState<string | null>(null);
  const [episodes, setEpisodes] = React.useState<Episode[]>([]);
  const [initialTime, setInitialTime] = React.useState<number>(0);

  const resumeKey =
    mediaType === "tv"
      ? `tv-${tmdbId}-s${season}-e${episode}`
      : `movie-${tmdbId}`;

  React.useEffect(() => {
    const saved = getWatchProgress(
      tmdbId,
      mediaType,
      mediaType === "tv" ? season : undefined,
      mediaType === "tv" ? episode : undefined
    );
    if (
      saved &&
      Number.isFinite(saved.progress) &&
      saved.progress > 1 &&
      !(saved.duration > 0 && saved.progress >= saved.duration - 5)
    ) {
      setInitialTime(saved.progress);
    } else {
      setInitialTime(0);
    }
  }, [tmdbId, mediaType, season, episode]);

  const lastSavedRef = React.useRef(0);

  const loadSources = React.useCallback(async () => {
    setLoading(true);
    setError(null);
    setStreamWarning(null);
    try {
      const res =
        mediaType === "movie"
          ? await fetchMovieSources(tmdbId)
          : await fetchTvEpisodeSources(tmdbId, season, episode);
      setData(res);
      const normalized = normalizeSources(res.sources, res.expiresAt);
      setNormalizedSources(normalized);
      failedAttemptIdsRef.current.clear();
      const best = selectBestSource(normalized);
      setSelectedSource(best?.raw ?? res.sources[0] ?? null);
      setActiveSourceId(best?.id ?? null);
      if (best) {
        analyticsRef.current.recordAttempt(best);
      }
      setActiveSubIdx(-1);
      setSelectedSubLang(null);
      setOpenProviders({});
      if (res.sources.length === 0) {
        setError("No playable sources found for this title.");
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Failed to connect to stream server."
      );
    } finally {
      setLoading(false);
    }
  }, [tmdbId, mediaType, season, episode]);

  React.useEffect(() => {
    let active = true;
    Promise.resolve().then(() => {
      if (active) loadSources();
    });
    return () => {
      active = false;
    };
  }, [loadSources]);

  React.useEffect(() => {
    if (mediaType !== "tv") return;
    fetch(`/api/tmdb/tv/${tmdbId}/season/${season}`)
      .then((r) => r.json())
      .then((d) => setEpisodes(d.episodes ?? []))
      .catch(() => setEpisodes([]));
  }, [mediaType, tmdbId, season]);

  const handleRefresh = async () => {
    if (!data?.responseId) {
      loadSources();
      return;
    }
    setRefreshing(true);
    try {
      await refreshCoreSource(data.responseId);
      await loadSources();
    } catch {
      await loadSources();
    } finally {
      setRefreshing(false);
    }
  };

  // Background Stage 1 probing & Stage 2 warm standby
  React.useEffect(() => {
    if (normalizedSources.length <= 1) return;
    const controller = new AbortController();
    const profile = getDeviceProfile();

    const updateSource = (updated: NormalizedSource) => {
      setNormalizedSources((prev) =>
        prev.map((s) => (s.id === updated.id ? updated : s))
      );
    };

    const timer = setTimeout(async () => {
      await probeAlternatives(
        normalizedSources,
        activeSourceId,
        updateSource,
        controller.signal
      );
      if (!controller.signal.aborted) {
        await prepareWarmStandby(
          normalizedSources,
          activeSourceId,
          profile,
          updateSource,
          controller.signal
        );
      }
    }, 1500);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [normalizedSources.length, activeSourceId]);

  const handleStreamFatal = React.useCallback(
    async (category: ErrorCategory, message: string) => {
      const current = normalizedSources.find((s) => s.id === activeSourceId);
      if (current) {
        failedAttemptIdsRef.current.add(current.id);
        analyticsRef.current.recordFailure(current);
        const updated = recordPlaybackFailure(
          current,
          category === "expired" || category === "auth"
        );
        setNormalizedSources((prev) =>
          prev.map((s) => (s.id === updated.id ? updated : s))
        );
      }

      const nextBest = selectBestSource(
        normalizedSources,
        failedAttemptIdsRef.current
      );

      if (nextBest) {
        setSwitching(true);
        switchStartRef.current = performance.now();
        setStreamWarning(
          `${message}. Automatically switching to ${nextBest.providerName} (${nextBest.serverName})...`
        );
        setSelectedSource(nextBest.raw);
        setActiveSourceId(nextBest.id);
        analyticsRef.current.recordAttempt(nextBest);
        analyticsRef.current.recordFailover(true);
        return;
      }

      analyticsRef.current.recordFailover(false);
      if ((category === "expired" || category === "auth") && data?.responseId) {
        try {
          await refreshCoreSource(data.responseId);
          await loadSources();
          return;
        } catch {
          // fall through to warning
        }
      }
      setStreamWarning(`${message}. No healthy alternative servers available.`);
    },
    [normalizedSources, activeSourceId, data?.responseId, loadSources]
  );

  const handleProgress = React.useCallback(
    (progress: number, duration: number, flush = false) => {
      const now = Date.now();
      if (!flush && now - lastSavedRef.current < 5000) return;
      lastSavedRef.current = now;
      saveWatchProgress({
        id: tmdbId,
        mediaType,
        title,
        posterPath,
        backdropPath,
        season: mediaType === "tv" ? season : undefined,
        episode: mediaType === "tv" ? episode : undefined,
        progress,
        duration,
      });
    },
    [tmdbId, mediaType, title, posterPath, backdropPath, season, episode]
  );

  const validSeasons = seasons.filter((s) => s.season_number > 0);

  return (
    <div className="mx-auto max-w-[1440px] px-4 pt-24 pb-16 sm:px-8">
      {/* Top Material 3 Workspace Header */}
      <div className="mb-5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex min-w-0 items-center gap-3">
          <Button
            render={<Link href={`/${mediaType}/${tmdbId}`} />}
            variant="tonal"
            size="sm"
            className="h-9 shrink-0 gap-1.5 rounded-full px-4 m3-label-large"
          >
            <ArrowLeft className="h-4 w-4" />
            Back
          </Button>
          <div className="min-w-0">
            <h1 className="truncate m3-headline-small text-on-surface">
              {title}
            </h1>
            {mediaType === "tv" && (
              <p className="m3-label-medium tabular-nums text-primary">
                Season {season} · Episode {episode}
              </p>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {mediaType === "tv" && validSeasons.length > 0 && (
            <>
              <Select
                value={String(season)}
                onValueChange={(s) =>
                  router.push(`/watch/tv/${tmdbId}?s=${s}&e=1`)
                }
              >
                <SelectTrigger size="sm" className="w-[132px] border-outline m3-label-medium">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {validSeasons.map((s) => (
                    <SelectItem key={s.id} value={String(s.season_number)}>
                      Season {s.season_number}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              {episodes.length > 0 && (
                <Select
                  value={String(episode)}
                  onValueChange={(ep) =>
                    router.push(`/watch/tv/${tmdbId}?s=${season}&e=${ep}`)
                  }
                >
                  <SelectTrigger size="sm" className="w-[180px] border-outline m3-label-medium">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {episodes.map((ep) => (
                      <SelectItem key={ep.id} value={String(ep.episode_number)}>
                        E{String(ep.episode_number).padStart(2, "0")} · {ep.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            </>
          )}

          <Button
            variant="tonal"
            size="sm"
            onClick={handleRefresh}
            disabled={loading || refreshing}
            className="h-9 gap-1.5 rounded-full px-4 m3-label-large"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 ${
                loading || refreshing ? "animate-spin" : ""
              }`}
            />
            Refresh
          </Button>
        </div>
      </div>

      {/* Main Grid: Player + Material 3 Sources Surface Panel */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
        <div className="min-w-0 space-y-4">
          {error && !selectedSource ? (
            <div className="flex aspect-video flex-col items-center justify-center rounded-3xl bg-error-container p-6 text-center ring-1 ring-error">
              <span className="mb-3 flex h-12 w-12 items-center justify-center rounded-lg bg-error text-on-error">
                <AlertCircle className="h-6 w-6" />
              </span>
              <p className="m3-title-large text-on-error-container">
                Stream Unavailable
              </p>
              <p className="mt-1 max-w-md m3-body-small text-on-error-container">
                {error} Make sure your stream server is running on your
                configured URL.
              </p>
              <Button
                onClick={loadSources}
                variant="filled"
                size="default"
                className="mt-5 rounded-full px-6 m3-label-large"
              >
                Retry Scrape
              </Button>
            </div>
          ) : (
            <VideoPlayer
              source={selectedSource}
              subtitles={data?.subtitles ?? []}
              posterUrl={backdropUrl}
              activeSubIdx={activeSubIdx}
              switching={switching}
              initialTime={initialTime}
              resumeKey={resumeKey}
              onSubtitleChange={setActiveSubIdx}
              onProgress={handleProgress}
              onStreamError={(msg) => setStreamWarning(msg)}
              onStreamFatal={handleStreamFatal}
              onManifestLoaded={(ms) => {
                setSwitching(false);
                if (switchStartRef.current > 0) {
                  analyticsRef.current.recordSwitch(
                    "automatic",
                    performance.now() - switchStartRef.current
                  );
                  switchStartRef.current = 0;
                }
                const current = normalizedSources.find(
                  (s) => s.id === activeSourceId
                );
                if (current) {
                  analyticsRef.current.recordManifestLoaded(ms, current);
                }
              }}
              onFirstFrame={(ms) => {
                setSwitching(false);
                setStreamWarning(null);
                const current = normalizedSources.find(
                  (s) => s.id === activeSourceId
                );
                if (current) {
                  analyticsRef.current.recordFirstFrame(ms, current);
                  const updated = recordPlaybackSuccess(current, ms);
                  setNormalizedSources((prev) =>
                    prev.map((s) => (s.id === updated.id ? updated : s))
                  );
                }
              }}
              onSegmentSpeed={(mbps) => {
                const current = normalizedSources.find(
                  (s) => s.id === activeSourceId
                );
                if (current) {
                  analyticsRef.current.recordSegmentSpeed(mbps, current);
                  const updated = recordSegmentSpeed(current, mbps);
                  setNormalizedSources((prev) =>
                    prev.map((s) => (s.id === updated.id ? updated : s))
                  );
                }
              }}
              onRebuffer={(durMs) => {
                const current = normalizedSources.find(
                  (s) => s.id === activeSourceId
                );
                if (current) {
                  analyticsRef.current.recordRebuffer(durMs, current);
                  const updated = recordRebuffer(current, durMs);
                  setNormalizedSources((prev) =>
                    prev.map((s) => (s.id === updated.id ? updated : s))
                  );
                }
              }}
              onQualityChange={() => {
                analyticsRef.current.recordQualityChange();
              }}
            />
          )}

          {streamWarning && (
            <div className="flex items-center gap-2.5 rounded-lg bg-error-container px-4 py-3 m3-body-small text-on-error-container ring-1 ring-error">
              <AlertCircle className="h-4 w-4 shrink-0 text-on-error-container" />
              <span>{streamWarning}</span>
            </div>
          )}
        </div>

        {/* Material 3 Sources & Subtitles Container */}
        <aside className="min-w-0 flex flex-col gap-4 rounded-3xl bg-surface-container-low p-5 shadow-elevation-1 ring-1 ring-outline-variant">
          <div className="flex items-center justify-between border-b border-outline-variant pb-3.5">
            <div className="flex items-center gap-2.5">
              <span className="flex h-8 w-8 items-center justify-center rounded-sm bg-primary-container text-on-primary-container">
                <Server className="h-4 w-4" />
              </span>
              <h2 className="m3-title-medium text-on-surface">
                Stream Sources
              </h2>
            </div>
            <Badge variant="tonal" className="rounded-full px-2.5 m3-label-medium tabular-nums">
              {data?.sources.length ?? 0} found
            </Badge>
          </div>

          <div className="max-h-[390px] space-y-2.5 overflow-y-auto p-0.5 pr-1.5">
            {loading && (
              <div className="space-y-2.5 py-2">
                <div className="m3-linear-progress" />
                <Skeleton className="h-16 rounded-lg" />
                <Skeleton className="h-16 rounded-lg" />
                <Skeleton className="h-16 rounded-lg" />
              </div>
            )}

            {!loading &&
              (() => {
                const providerMap = new Map<
                  string,
                  { provider: Source["provider"]; sources: Source[] }
                >();
                for (const src of data?.sources ?? []) {
                  const key = src.provider.id || src.provider.name;
                  const existing = providerMap.get(key);
                  if (existing) {
                    existing.sources.push(src);
                  } else {
                    providerMap.set(key, {
                      provider: src.provider,
                      sources: [src],
                    });
                  }
                }
                return Array.from(providerMap.values()).map(
                  ({ provider, sources }) => {
                    const key = provider.id || provider.name;
                    const hasActive = sources.some(
                      (s) => selectedSource?.url === s.url
                    );
                    const hasMultiple = sources.length > 1;
                    const isOpen = hasMultiple
                      ? (openProviders[key] ?? hasActive)
                      : true;

                    return (
                      <div
                        key={key}
                        className={cn(
                          "rounded-lg p-3 transition-colors",
                          hasActive
                            ? "bg-surface-container-high ring-1 ring-primary"
                            : "bg-surface-container ring-1 ring-outline-variant"
                        )}
                      >
                        {hasMultiple ? (
                          <button
                            type="button"
                            onClick={() =>
                              setOpenProviders((prev) => ({
                                ...prev,
                                [key]: !(prev[key] ?? hasActive),
                              }))
                            }
                            className="flex w-full items-center justify-between gap-2 px-1 py-0.5 text-left"
                          >
                            <span className="truncate m3-label-medium text-on-surface">
                              {provider.name}
                            </span>
                            <div className="flex shrink-0 items-center gap-1.5">
                              <Badge
                                variant="outline"
                                className="h-5 rounded-full border-outline px-2 m3-label-small tabular-nums"
                              >
                                {sources.length} sources
                              </Badge>
                              <ChevronDown
                                className={`h-4 w-4 text-on-surface-variant transition-transform ${
                                  isOpen ? "rotate-180" : ""
                                }`}
                              />
                            </div>
                          </button>
                        ) : (
                          <div className="mb-2 flex items-center justify-between px-1">
                            <span className="truncate m3-label-medium text-on-surface">
                              {provider.name}
                            </span>
                          </div>
                        )}

                        {isOpen && (
                          <div
                            className={`space-y-1.5 ${hasMultiple ? "mt-2.5" : ""}`}
                          >
                            {sources.map((src, idx) => {
                              const isActive = selectedSource?.url === src.url;
                              const norm = normalizedSources.find(
                                (n) => n.url === src.url
                              );
                              const healthStatus = norm?.health.status ?? "unknown";
                              return (
                                <button
                                  key={`${provider.id}-${idx}-${src.url}`}
                                  type="button"
                                  onClick={() => {
                                    setStreamWarning(null);
                                    switchStartRef.current = performance.now();
                                    setSwitching(true);
                                    setSelectedSource(src);
                                    if (norm) {
                                      setActiveSourceId(norm.id);
                                      analyticsRef.current.recordAttempt(norm);
                                    }
                                    analyticsRef.current.recordSwitch("manual", 0);
                                  }}
                                  className={cn(
                                    "m3-state-layer flex w-full items-center justify-between rounded-md px-3 py-2.5 text-left transition-all",
                                    isActive
                                      ? "bg-secondary-container text-on-secondary-container shadow-elevation-1"
                                      : "bg-surface-container-low text-on-surface-variant hover:bg-surface-container-highest hover:text-on-surface"
                                  )}
                                >
                                  <div className="flex min-w-0 items-center gap-2 font-mono m3-label-small uppercase">
                                    <span
                                      className={cn(
                                        "font-medium",
                                        isActive
                                          ? "text-on-secondary-container"
                                          : "text-primary"
                                      )}
                                    >
                                      {src.quality || "AUTO"}
                                    </span>
                                    <span className="text-on-surface-variant">·</span>
                                    <span>{src.type}</span>
                                    {isActive && (
                                      <Check className="h-3.5 w-3.5 shrink-0 text-primary" />
                                    )}
                                  </div>
                                  <Sparkles
                                    className={cn(
                                      "h-3.5 w-3.5 shrink-0",
                                      isActive
                                        ? "text-primary"
                                        : "text-on-surface-variant"
                                    )}
                                  />
                                </button>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    );
                  }
                );
              })()}
          </div>

          {data && data.subtitles.length > 0 && (
            <div className="border-t border-outline-variant pt-4">
              <div className="mb-3 flex items-center justify-between">
                <div className="flex items-center gap-2 m3-label-medium text-on-surface">
                  <Captions className="h-4 w-4 text-primary" />
                  Subtitles ({data.subtitles.length})
                </div>
                {activeSubIdx >= 0 && (
                  <button
                    type="button"
                    onClick={() => setActiveSubIdx(-1)}
                    className="m3-state-layer rounded-full bg-surface-container-high px-2.5 py-1 m3-label-small text-on-surface-variant transition-colors hover:bg-error-container hover:text-on-error-container"
                  >
                    Turn Off
                  </button>
                )}
              </div>

              <div className="space-y-2.5">
                {(() => {
                  const subMap = new Map<
                    string,
                    Array<{ sub: (typeof data.subtitles)[number]; idx: number }>
                  >();
                  data.subtitles.forEach((sub, idx) => {
                    const lang =
                      sub.label.replace(/\s*[\(\[\-].*$/, "").trim() ||
                      sub.label.trim();
                    const existing = subMap.get(lang);
                    if (existing) {
                      existing.push({ sub, idx });
                    } else {
                      subMap.set(lang, [{ sub, idx }]);
                    }
                  });
                  const languages = Array.from(subMap.entries());
                  const activeLang =
                    selectedSubLang && subMap.has(selectedSubLang)
                      ? selectedSubLang
                      : null;
                  const selectedItems = activeLang
                    ? (subMap.get(activeLang) ?? [])
                    : [];
                  const hasMultipleSubs = selectedItems.length > 1;

                  return (
                    <>
                      {/* Material 3 Language Selector */}
                      <div className="relative">
                        <button
                          type="button"
                          onClick={() => setLangDropdownOpen((prev) => !prev)}
                          className="m3-state-layer flex h-10 w-full items-center justify-between rounded-full border border-outline bg-surface-container-high px-4 m3-label-medium text-on-surface transition-colors focus-visible:border-2 focus-visible:border-primary"
                        >
                          <span
                            className={cn(
                              "truncate",
                              activeLang
                                ? "text-on-surface"
                                : "text-on-surface-variant"
                            )}
                          >
                            {activeLang ?? "Select subtitle language..."}
                          </span>
                          <ChevronDown
                            className={`h-4 w-4 shrink-0 text-on-surface-variant transition-transform ${
                              langDropdownOpen ? "rotate-180" : ""
                            }`}
                          />
                        </button>

                        {langDropdownOpen && (
                          <div className="absolute right-0 left-0 z-20 mt-1.5 max-h-[210px] overflow-y-auto rounded-lg bg-surface-container-high p-1.5 shadow-elevation-3 ring-1 ring-outline-variant">
                            {languages.map(([lang, items]) => {
                              const isSelected = activeLang === lang;
                              const hasActiveTrack = items.some(
                                ({ idx }) => activeSubIdx === idx
                              );
                              return (
                                <button
                                  key={lang}
                                  type="button"
                                  onClick={() => {
                                    setSelectedSubLang(lang);
                                    setLangDropdownOpen(false);
                                    setSubDropdownOpen(true);
                                  }}
                                  className={cn(
                                    "m3-state-layer flex w-full items-center justify-between rounded-md px-3 py-2 text-left m3-body-medium transition-colors",
                                    isSelected || hasActiveTrack
                                      ? "bg-secondary-container text-on-secondary-container"
                                      : "text-on-surface hover:bg-surface-container-highest"
                                  )}
                                >
                                  <span className="truncate">{lang}</span>
                                  <div className="flex shrink-0 items-center gap-1.5">
                                    {items.length > 1 && (
                                      <span className="font-mono m3-label-small tabular-nums text-on-surface-variant">
                                        {items.length}
                                      </span>
                                    )}
                                    {isSelected && (
                                      <Check className="h-3.5 w-3.5 text-primary" />
                                    )}
                                  </div>
                                </button>
                              );
                            })}
                          </div>
                        )}
                      </div>

                      {/* Subtitles for selected language */}
                      {activeLang && selectedItems.length > 0 && (
                        <div className="rounded-lg bg-surface-container p-2.5 ring-1 ring-outline-variant">
                          {hasMultipleSubs ? (
                            <button
                              type="button"
                              onClick={() =>
                                setSubDropdownOpen((prev) => !prev)
                              }
                              className="flex w-full items-center justify-between gap-2 px-1 py-0.5 text-left"
                            >
                              <span className="truncate m3-label-medium text-on-surface">
                                {activeLang} Subtitles
                              </span>
                              <div className="flex shrink-0 items-center gap-1.5">
                                <Badge
                                  variant="outline"
                                  className="h-5 rounded-full border-outline px-2 m3-label-small tabular-nums"
                                >
                                  {selectedItems.length}
                                </Badge>
                                <ChevronDown
                                  className={`h-4 w-4 text-on-surface-variant transition-transform ${
                                    subDropdownOpen ? "rotate-180" : ""
                                  }`}
                                />
                              </div>
                            </button>
                          ) : (
                            <div className="mb-1.5 px-1 m3-label-medium text-on-surface">
                              {activeLang} Subtitle
                            </div>
                          )}

                          {(!hasMultipleSubs || subDropdownOpen) && (
                            <div
                              className={`max-h-[165px] space-y-1.5 overflow-y-auto pr-1 ${
                                hasMultipleSubs ? "mt-2" : ""
                              }`}
                            >
                              {selectedItems.map(({ sub, idx }) => {
                                const isActive = activeSubIdx === idx;
                                return (
                                  <button
                                    key={`${sub.url}-${idx}`}
                                    type="button"
                                    onClick={() =>
                                      setActiveSubIdx(isActive ? -1 : idx)
                                    }
                                    className={cn(
                                      "m3-state-layer flex w-full items-center justify-between rounded-md px-3 py-2 text-left transition-all",
                                      isActive
                                        ? "bg-secondary-container text-on-secondary-container"
                                        : "bg-surface-container-low text-on-surface-variant hover:bg-surface-container-highest hover:text-on-surface"
                                    )}
                                  >
                                    <span className="truncate m3-label-medium">
                                      {sub.label}
                                    </span>
                                    <div className="flex shrink-0 items-center gap-1.5">
                                      <span className="font-mono m3-label-small uppercase text-on-surface-variant">
                                        {sub.format}
                                      </span>
                                      {isActive && (
                                        <Check className="h-3.5 w-3.5 text-primary" />
                                      )}
                                    </div>
                                  </button>
                                );
                              })}
                            </div>
                          )}
                        </div>
                      )}
                    </>
                  );
                })()}
              </div>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}
