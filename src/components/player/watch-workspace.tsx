"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowLeft,
  Captions,
  Check,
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
import { saveWatchProgress } from "@/lib/storage";
import { VideoPlayer } from "./video-player";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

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
  const [selectedSource, setSelectedSource] = React.useState<Source | null>(
    null
  );
  const [loading, setLoading] = React.useState(true);
  const [refreshing, setRefreshing] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [streamWarning, setStreamWarning] = React.useState<string | null>(null);
  const [episodes, setEpisodes] = React.useState<Episode[]>([]);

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
      setSelectedSource(res.sources[0] ?? null);
      if (res.sources.length === 0) {
        setError("CinePro Core returned 0 playable sources for this title.");
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Failed to connect to CinePro Core."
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

  const handleProgress = React.useCallback(
    (progress: number, duration: number) => {
      const now = Date.now();
      if (now - lastSavedRef.current < 8000) return;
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
      {/* Top Bar */}
      <div className="mb-5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Button
            render={<Link href={`/${mediaType}/${tmdbId}`} />}
            variant="outline"
            size="sm"
            className="gap-1.5 rounded-full border-white/10 bg-white/[0.03]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back
          </Button>
          <div>
            <h1 className="font-heading text-lg font-bold tracking-tight sm:text-2xl">
              {title}
            </h1>
            {mediaType === "tv" && (
              <p className="font-mono text-xs text-accent">
                Season {season} · Episode {episode}
              </p>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2">
          {mediaType === "tv" && validSeasons.length > 0 && (
            <>
              <Select
                value={String(season)}
                onValueChange={(s) =>
                  router.push(`/watch/tv/${tmdbId}?s=${s}&e=1`)
                }
              >
                <SelectTrigger className="h-8 w-[125px] rounded-full border-white/10 bg-white/[0.03] font-mono text-xs">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="border-white/10 bg-[#0d0d12]">
                  {validSeasons.map((s) => (
                    <SelectItem
                      key={s.id}
                      value={String(s.season_number)}
                      className="font-mono text-xs"
                    >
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
                  <SelectTrigger className="h-8 w-[160px] rounded-full border-white/10 bg-white/[0.03] font-mono text-xs">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="border-white/10 bg-[#0d0d12]">
                    {episodes.map((ep) => (
                      <SelectItem
                        key={ep.id}
                        value={String(ep.episode_number)}
                        className="font-mono text-xs"
                      >
                        E{String(ep.episode_number).padStart(2, "0")} · {ep.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            </>
          )}

          <Button
            variant="outline"
            size="sm"
            onClick={handleRefresh}
            disabled={loading || refreshing}
            className="h-8 gap-1.5 rounded-full border-white/10 bg-white/[0.03] font-mono text-xs"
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

      {/* Main Grid: Player + Sources Sidebar */}
      <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
        <div className="space-y-4">
          {error && !selectedSource ? (
            <div className="flex aspect-video flex-col items-center justify-center rounded-2xl border border-rose-500/25 bg-rose-500/[0.04] p-6 text-center">
              <AlertCircle className="mb-3 h-8 w-8 text-rose-400" />
              <p className="font-heading text-lg font-semibold text-foreground">
                Stream Unavailable
              </p>
              <p className="mt-1 max-w-md text-xs text-muted-foreground">
                {error} Make sure CinePro Core is running on your configured URL.
              </p>
              <Button
                onClick={loadSources}
                variant="outline"
                size="sm"
                className="mt-5 rounded-full border-white/15"
              >
                Retry Scrape
              </Button>
            </div>
          ) : (
            <VideoPlayer
              source={selectedSource}
              subtitles={data?.subtitles ?? []}
              posterUrl={backdropUrl}
              onProgress={handleProgress}
              onStreamError={(msg) => setStreamWarning(msg)}
            />
          )}

          {streamWarning && (
            <div className="flex items-center gap-2 rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-2.5 text-xs text-amber-200">
              <AlertCircle className="h-4 w-4 shrink-0" />
              {streamWarning}
            </div>
          )}
        </div>

        {/* Sources & Subtitles Panel */}
        <aside className="flex flex-col gap-4 rounded-2xl border border-white/8 bg-[#0b0b10] p-4">
          <div className="flex items-center justify-between border-b border-white/8 pb-3">
            <div className="flex items-center gap-2">
              <Server className="h-4 w-4 text-accent" />
              <h2 className="font-heading text-sm font-semibold tracking-wide">
                Stream Sources
              </h2>
            </div>
            <Badge
              variant="outline"
              className="border-white/10 font-mono text-[10px] text-muted-foreground"
            >
              {data?.sources.length ?? 0} found
            </Badge>
          </div>

          <div className="max-h-[380px] space-y-2 overflow-y-auto pr-1">
            {loading && (
              <p className="py-8 text-center font-mono text-xs text-muted-foreground">
                Scraping providers...
              </p>
            )}

            {!loading &&
              data?.sources.map((src, idx) => {
                const isActive = selectedSource?.url === src.url;
                return (
                  <button
                    key={`${src.provider.id}-${idx}`}
                    type="button"
                    onClick={() => {
                      setStreamWarning(null);
                      setSelectedSource(src);
                    }}
                    className={`flex w-full items-center justify-between rounded-xl border px-3.5 py-2.5 text-left transition-all ${
                      isActive
                        ? "border-accent/60 bg-accent/12"
                        : "border-white/8 bg-white/[0.02] hover:border-white/20"
                    }`}
                  >
                    <div className="min-w-0 space-y-0.5">
                      <div className="flex items-center gap-2">
                        <span className="truncate text-xs font-medium text-foreground">
                          {src.provider.name}
                        </span>
                        {isActive && (
                          <Check className="h-3.5 w-3.5 shrink-0 text-accent" />
                        )}
                      </div>
                      <div className="flex items-center gap-1.5 font-mono text-[10px] uppercase text-muted-foreground">
                        <span className="text-accent">{src.quality || "AUTO"}</span>
                        <span>•</span>
                        <span>{src.type}</span>
                      </div>
                    </div>

                    <Sparkles
                      className={`h-3.5 w-3.5 shrink-0 ${
                        isActive ? "text-accent" : "text-white/15"
                      }`}
                    />
                  </button>
                );
              })}
          </div>

          {data && data.subtitles.length > 0 && (
            <div className="border-t border-white/8 pt-3">
              <div className="mb-2 flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-wider text-muted-foreground">
                <Captions className="h-3.5 w-3.5 text-accent" />
                {data.subtitles.length} Subtitles Available
              </div>
              <p className="text-[11px] text-muted-foreground">
                Use the <span className="text-foreground">CC</span> button in the
                player bar to cycle subtitle tracks.
              </p>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}
