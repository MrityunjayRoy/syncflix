"use client";

import * as React from "react";
import { usePathname } from "next/navigation";
import Hls from "hls.js";
import {
  Captions,
  Check,
  ChevronLeft,
  ChevronRight,
  Loader2,
  Maximize,
  Minimize,
  Pause,
  PictureInPicture2,
  Play,
  RotateCcw,
  RotateCw,
  Settings,
  Volume2,
  VolumeX,
} from "lucide-react";
import type { Source, Subtitle } from "@/lib/types";
import { buildHlsConfig, getDeviceProfile } from "@/lib/streaming/device-profile";
import { classifyHlsError } from "@/lib/streaming/error-classifier";
import type {
  AudioTrackOption,
  ErrorCategory,
  QualityLevel,
} from "@/lib/streaming/types";
import { Slider } from "@/components/ui/slider";
import { cn } from "@/lib/utils";

interface VideoPlayerProps {
  source: Source | null;
  subtitles: Subtitle[];
  posterUrl?: string | null;
  activeSubIdx?: number;
  switching?: boolean;
  onSubtitleChange?: (idx: number) => void;
  onProgress?: (currentTime: number, duration: number) => void;
  onStreamError?: (message: string) => void;
  onStreamFatal?: (category: ErrorCategory, message: string) => void;
  onManifestLoaded?: (latencyMs: number) => void;
  onFirstFrame?: (startupMs: number) => void;
  onSegmentSpeed?: (mbps: number) => void;
  onRebuffer?: (durationMs: number) => void;
  onQualityChange?: () => void;
}

function formatTime(sec: number): string {
  if (!Number.isFinite(sec) || sec < 0) return "00:00";
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  const s = Math.floor(sec % 60);
  if (h > 0) {
    return `${h}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  }
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

function srtToVtt(srt: string): string {
  const cleaned = srt
    .replace(/\r+/g, "")
    .replace(/(\d{2}:\d{2}:\d{2}),(\d{3})/g, "$1.$2");
  return `WEBVTT\n\n${cleaned}`;
}

export function VideoPlayer({
  source,
  subtitles,
  posterUrl,
  activeSubIdx: controlledSubIdx,
  switching = false,
  onSubtitleChange,
  onProgress,
  onStreamError,
  onStreamFatal,
  onManifestLoaded,
  onFirstFrame,
  onSegmentSpeed,
  onRebuffer,
  onQualityChange,
}: VideoPlayerProps) {
  const containerRef = React.useRef<HTMLDivElement>(null);
  const pathname = usePathname();
  const [mountPath] = React.useState(pathname);
  const isRouteActive = pathname === mountPath;

  const videoRef = React.useRef<HTMLVideoElement>(null);
  const hlsRef = React.useRef<Hls | null>(null);

  const [playing, setPlaying] = React.useState(false);
  const [buffering, setBuffering] = React.useState(false);
  const [muted, setMuted] = React.useState(false);
  const [volume, setVolume] = React.useState(1);
  const [currentTime, setCurrentTime] = React.useState(0);
  const [duration, setDuration] = React.useState(0);
  const [isFullscreen, setIsFullscreen] = React.useState(false);
  const [showControls, setShowControls] = React.useState(true);
  const [internalSubIdx, setInternalSubIdx] = React.useState<number>(-1);
  const activeSubIdx = controlledSubIdx ?? internalSubIdx;
  const setActiveSubIdx = React.useCallback(
    (value: number | ((prev: number) => number)) => {
      const next = typeof value === "function" ? value(activeSubIdx) : value;
      if (onSubtitleChange) {
        onSubtitleChange(next);
      } else {
        setInternalSubIdx(next);
      }
    },
    [activeSubIdx, onSubtitleChange]
  );
  const [subBlobUrl, setSubBlobUrl] = React.useState<string | null>(null);
  const [activeCueText, setActiveCueText] = React.useState<string>("");
  const [playbackRate, setPlaybackRate] = React.useState<number>(1);
  const [loop, setLoop] = React.useState<boolean>(false);
  const [subSize, setSubSize] = React.useState<"sm" | "md" | "lg">("md");
  const [subBg, setSubBg] = React.useState<"shadow" | "box" | "opaque">("box");
  const [showSettings, setShowSettings] = React.useState<boolean>(false);
  const [settingsTab, setSettingsTab] = React.useState<
    "main" | "speed" | "captions" | "quality" | "audio"
  >("main");
  const [qualityLevels, setQualityLevels] = React.useState<QualityLevel[]>([]);
  const [selectedQuality, setSelectedQuality] = React.useState<number>(-1);
  const [audioTracks, setAudioTracks] = React.useState<AudioTrackOption[]>([]);
  const [selectedAudioTrack, setSelectedAudioTrack] = React.useState<number>(-1);

  const resumeTimeRef = React.useRef<number>(0);
  const wasPlayingRef = React.useRef<boolean>(false);
  const loadStartRef = React.useRef<number>(0);
  const rebufferStartRef = React.useRef<number | null>(null);
  const retryCountRef = React.useRef<{ network: number; media: number }>({
    network: 0,
    media: 0,
  });

  const hideTimerRef = React.useRef<ReturnType<typeof setTimeout> | null>(null);

  const revealControls = React.useCallback(() => {
    setShowControls(true);
    if (hideTimerRef.current) clearTimeout(hideTimerRef.current);
    hideTimerRef.current = setTimeout(() => {
      if (playing) setShowControls(false);
    }, 3000);
  }, [playing]);

  // Load selected subtitle (convert SRT -> VTT if needed)
  React.useEffect(() => {
    let revokedUrl: string | null = null;
    let active = true;

    const loadSub = async () => {
      if (activeSubIdx < 0 || !subtitles[activeSubIdx]) {
        if (active) setSubBlobUrl(null);
        return;
      }

      const sub = subtitles[activeSubIdx];
      if (sub.format === "vtt") {
        if (active) setSubBlobUrl(sub.url);
        return;
      }

      try {
        const res = await fetch(sub.url);
        const text = await res.text();
        const vtt = sub.format === "srt" ? srtToVtt(text) : text;
        const blob = new Blob([vtt], { type: "text/vtt" });
        revokedUrl = URL.createObjectURL(blob);
        if (active) setSubBlobUrl(revokedUrl);
      } catch {
        if (active) setSubBlobUrl(sub.url);
      }
    };

    loadSub();

    return () => {
      active = false;
      if (revokedUrl) URL.revokeObjectURL(revokedUrl);
    };
  }, [activeSubIdx, subtitles]);

  // Sync playbackRate and loop to video element
  React.useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    video.playbackRate = playbackRate;
  }, [playbackRate, source]);

  React.useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    video.loop = loop;
  }, [loop, source]);

  // Listen to textTrack cues for custom styled subtitle rendering
  React.useEffect(() => {
    const video = videoRef.current;
    if (!video || !subBlobUrl) {
      setActiveCueText("");
      return;
    }

    const syncTrack = () => {
      const track = video.textTracks?.[0];
      if (!track) return;
      track.mode = "hidden";
      const handleCueChange = () => {
        const cues = track.activeCues;
        if (!cues || cues.length === 0) {
          setActiveCueText("");
          return;
        }
        const texts = Array.from(cues)
          .map((c) => (c as VTTCue).text ?? "")
          .filter(Boolean);
        setActiveCueText(texts.join("\n"));
      };
      track.addEventListener("cuechange", handleCueChange);
      handleCueChange();
      return () => {
        track.removeEventListener("cuechange", handleCueChange);
      };
    };

    let cleanup = syncTrack();
    const onAddTrack = () => {
      cleanup?.();
      cleanup = syncTrack();
    };
    video.textTracks?.addEventListener("addtrack", onAddTrack);

    return () => {
      cleanup?.();
      video.textTracks?.removeEventListener("addtrack", onAddTrack);
      setActiveCueText("");
    };
  }, [subBlobUrl]);

  // Stop playback immediately if route changes or page hides
  React.useEffect(() => {
    const stopPlayback = () => {
      if (hlsRef.current) {
        hlsRef.current.destroy();
        hlsRef.current = null;
      }
      const video = videoRef.current;
      if (video) {
        video.pause();
        video.removeAttribute("src");
        video.load();
      }
    };

    if (!isRouteActive) {
      stopPlayback();
    }

    window.addEventListener("pagehide", stopPlayback);
    return () => {
      window.removeEventListener("pagehide", stopPlayback);
    };
  }, [isRouteActive]);

  // Attach HLS or native source
  React.useEffect(() => {
  // Initialize or reuse HLS / video source with position restoration
  React.useEffect(() => {
    const video = videoRef.current;
    if (!video || !source || source.type === "embed" || !isRouteActive) return;

    // Capture current playback position & state before switching
    if (video.currentTime > 0 && Number.isFinite(video.currentTime)) {
      resumeTimeRef.current = video.currentTime;
    }
    wasPlayingRef.current = !video.paused || wasPlayingRef.current;
    loadStartRef.current = performance.now();
    retryCountRef.current = { network: 0, media: 0 };
    setQualityLevels([]);
    setSelectedQuality(-1);
    setAudioTracks([]);
    setSelectedAudioTrack(-1);

    const isHls =
      source.type === "hls" || source.url.toLowerCase().includes(".m3u8");

    const restorePosition = () => {
      const targetTime = resumeTimeRef.current;
      if (targetTime > 1 && Number.isFinite(video.duration)) {
        const clamped = Math.min(targetTime, Math.max(0, video.duration - 1));
        if (clamped > 0) {
          video.currentTime = clamped;
        }
      }
      if (wasPlayingRef.current || targetTime === 0) {
        video.play().catch(() => {});
      }
    };

    if (isHls && Hls.isSupported()) {
      let hls = hlsRef.current;
      if (!hls) {
        const profile = getDeviceProfile();
        hls = new Hls(buildHlsConfig(profile));
        hlsRef.current = hls;
        hls.attachMedia(video);
      } else {
        hls.stopLoad();
      }

      const onManifestParsed = () => {
        setBuffering(false);
        const manifestMs = Math.round(performance.now() - loadStartRef.current);
        onManifestLoaded?.(manifestMs);

        const levels: QualityLevel[] = hls!.levels.map((lvl, idx) => ({
          index: idx,
          height: lvl.height || 0,
          width: lvl.width || 0,
          bitrate: lvl.bitrate || 0,
          label: lvl.height
            ? `${lvl.height}p`
            : `${Math.round((lvl.bitrate || 0) / 1000)} kbps`,
        }));
        setQualityLevels(levels);
        restorePosition();
      };

      const onLevelSwitched = () => {
        onQualityChange?.();
      };

      const onAudioTracksUpdated = () => {
        const tracks: AudioTrackOption[] = hls!.audioTracks.map((t, idx) => ({
          id: idx,
          name: t.name || t.lang || `Track ${idx + 1}`,
          lang: t.lang || "und",
        }));
        setAudioTracks(tracks);
        setSelectedAudioTrack(hls!.audioTrack);
      };

      const onFragLoaded = (
        _evt: unknown,
        data: { frag?: { stats?: { total?: number; loading?: { start?: number; end?: number } } } }
      ) => {
        const stats = data.frag?.stats;
        if (stats?.total && stats.loading?.start && stats.loading?.end) {
          const durationSec = (stats.loading.end - stats.loading.start) / 1000;
          if (durationSec > 0) {
            const mbps = (stats.total * 8) / (durationSec * 1_000_000);
            onSegmentSpeed?.(mbps);
          }
        }
      };

      const onError = (_event: unknown, data: import("hls.js").ErrorData) => {
        if (!data.fatal) return;
        const classified = classifyHlsError(data);

        if (
          classified.action === "recover_media" &&
          retryCountRef.current.media < 1
        ) {
          retryCountRef.current.media += 1;
          hls!.recoverMediaError();
          return;
        }
        if (
          classified.action === "retry" &&
          retryCountRef.current.network < 2
        ) {
          retryCountRef.current.network += 1;
          hls!.startLoad();
          return;
        }

        setBuffering(false);
        onStreamFatal?.(classified.category, classified.message);
        onStreamError?.(
          `${classified.message}. Switching to another server...`
        );
      };

      hls.on(Hls.Events.MANIFEST_PARSED, onManifestParsed);
      hls.on(Hls.Events.LEVEL_SWITCHED, onLevelSwitched);
      hls.on(Hls.Events.AUDIO_TRACKS_UPDATED, onAudioTracksUpdated);
      hls.on(Hls.Events.FRAG_LOADED, onFragLoaded);
      hls.on(Hls.Events.ERROR, onError);

      hls.loadSource(source.url);

      return () => {
        hls?.off(Hls.Events.MANIFEST_PARSED, onManifestParsed);
        hls?.off(Hls.Events.LEVEL_SWITCHED, onLevelSwitched);
        hls?.off(Hls.Events.AUDIO_TRACKS_UPDATED, onAudioTracksUpdated);
        hls?.off(Hls.Events.FRAG_LOADED, onFragLoaded);
        hls?.off(Hls.Events.ERROR, onError);
      };
    } else {
      if (hlsRef.current) {
        hlsRef.current.destroy();
        hlsRef.current = null;
      }
      video.src = source.url;
      video.load();
      const onLoadedMetadata = () => restorePosition();
      video.addEventListener("loadedmetadata", onLoadedMetadata, { once: true });
      return () => {
        video.removeEventListener("loadedmetadata", onLoadedMetadata);
        video.pause();
        video.removeAttribute("src");
        video.load();
      };
    }
  }, [
    source,
    isRouteActive,
    onStreamError,
    onStreamFatal,
    onManifestLoaded,
    onSegmentSpeed,
    onQualityChange,
  ]);

  // Fullscreen listener
  React.useEffect(() => {
    const onFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener("fullscreenchange", onFsChange);
    return () => document.removeEventListener("fullscreenchange", onFsChange);
  }, []);

  const togglePlay = React.useCallback(() => {
    const video = videoRef.current;
    if (!video) return;
    if (video.paused) {
      video.play().catch(() => {});
    } else {
      video.pause();
    }
  }, []);

  const toggleMute = React.useCallback(() => {
    const video = videoRef.current;
    if (!video) return;
    video.muted = !video.muted;
    setMuted(video.muted);
  }, []);

  const toggleFullscreen = React.useCallback(() => {
    const el = containerRef.current;
    if (!el) return;
    if (!document.fullscreenElement) {
      el.requestFullscreen().catch(() => {});
    } else {
      document.exitFullscreen().catch(() => {});
    }
  }, []);

  // Keyboard shortcuts
  React.useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement
      ) {
        return;
      }
      const video = videoRef.current;
      if (!video) return;
      if (e.key === " " || e.key.toLowerCase() === "k") {
        e.preventDefault();
        togglePlay();
      } else if (e.key.toLowerCase() === "f") {
        e.preventDefault();
        toggleFullscreen();
      } else if (e.key.toLowerCase() === "m") {
        e.preventDefault();
        toggleMute();
      } else if (e.key === "ArrowRight") {
        video.currentTime = Math.min(video.duration || 0, video.currentTime + 10);
      } else if (e.key === "ArrowLeft") {
        video.currentTime = Math.max(0, video.currentTime - 10);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [togglePlay, toggleFullscreen, toggleMute]);

  const skipBy = React.useCallback((seconds: number) => {
    const video = videoRef.current;
    if (!video) return;
    const next = Math.max(
      0,
      Math.min(video.duration || 0, video.currentTime + seconds)
    );
    video.currentTime = next;
    setCurrentTime(next);
  }, []);

  const togglePiP = React.useCallback(async () => {
    const video = videoRef.current;
    if (!video || !document.pictureInPictureEnabled) return;
    try {
      if (document.pictureInPictureElement) {
        await document.exitPictureInPicture();
      } else {
        await video.requestPictureInPicture();
      }
    } catch {
      // ignore PiP errors
    }
  }, []);

  if (!source) {
    return (
      <div className="relative flex aspect-video w-full flex-col items-center justify-center overflow-hidden rounded-3xl bg-surface-container-low shadow-elevation-2 ring-1 ring-outline-variant">
        <div className="m3-linear-progress absolute inset-x-0 top-0" />
        <div className="space-y-3 text-center">
          <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-lg bg-primary-container text-on-primary-container">
            <Loader2 className="h-6 w-6 animate-spin" />
          </span>
          <p className="m3-body-medium text-on-surface-variant">
            Resolving stream sources...
          </p>
        </div>
      </div>
    );
  }

  if (source.type === "embed") {
    return (
      <div className="relative aspect-video w-full overflow-hidden rounded-3xl bg-black shadow-elevation-3 ring-1 ring-outline-variant">
        {isRouteActive && (
          <iframe
            src={source.url}
            className="h-full w-full"
            allowFullScreen
            allow="autoplay; fullscreen; picture-in-picture"
            referrerPolicy="no-referrer"
          />
        )}
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      onMouseMove={revealControls}
      onMouseLeave={() => playing && setShowControls(false)}
      className={cn(
        "group relative aspect-video w-full overflow-hidden bg-black shadow-elevation-3 ring-1 ring-outline-variant select-none",
        isFullscreen ? "rounded-none" : "rounded-3xl"
      )}
    >
      <video
        ref={videoRef}
        poster={posterUrl ?? undefined}
        playsInline
        crossOrigin="anonymous"
        onClick={togglePlay}
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onLoadedData={() => {
          if (loadStartRef.current > 0) {
            onFirstFrame?.(Math.round(performance.now() - loadStartRef.current));
          }
        }}
        onWaiting={() => {
          setBuffering(true);
          if (rebufferStartRef.current === null) {
            rebufferStartRef.current = performance.now();
          }
        }}
        onPlaying={() => {
          setBuffering(false);
          if (rebufferStartRef.current !== null) {
            const dur = Math.round(performance.now() - rebufferStartRef.current);
            rebufferStartRef.current = null;
            if (dur > 150) {
              onRebuffer?.(dur);
            }
          }
        }}
        onCanPlay={() => setBuffering(false)}
        onTimeUpdate={(e) => {
          const v = e.currentTarget;
          setCurrentTime(v.currentTime);
          setDuration(v.duration || 0);
          if (v.duration > 0) {
            onProgress?.(v.currentTime, v.duration);
          }
        }}
        onError={() => {
          setBuffering(false);
          onStreamError?.("Stream failed to load. Try another provider.");
        }}
        className="h-full w-full object-contain"
      >
        {subBlobUrl && (
          <track
            kind="subtitles"
            src={subBlobUrl}
            srcLang="en"
            label={subtitles[activeSubIdx]?.label ?? "Subtitles"}
            default
          />
        )}
      </video>

      {/* Custom Styled Subtitle Overlay */}
      {activeCueText && (
        <div
          className={`pointer-events-none absolute inset-x-4 flex justify-center transition-all duration-200 ${
            showControls ? "bottom-22" : "bottom-6"
          }`}
        >
          <span
            className={`max-w-[85%] whitespace-pre-line rounded-xl px-3.5 py-1.5 text-center leading-snug font-medium text-white ${
              subSize === "sm"
                ? "text-xs sm:text-sm"
                : subSize === "lg"
                  ? "text-lg sm:text-2xl"
                  : "text-sm sm:text-lg"
            } ${
              subBg === "opaque"
                ? "bg-black/92"
                : subBg === "box"
                  ? "bg-black/65 backdrop-blur-md"
                  : "[text-shadow:0_2px_6px_rgba(0,0,0,0.95),0_0_2px_rgba(0,0,0,1)]"
            }`}
          >
            {activeCueText}
          </span>
        </div>
      )}

      {/* Buffering Indicator */}
      {buffering && (
        <>
          <div className="m3-linear-progress pointer-events-none absolute inset-x-0 top-0 z-20" />
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-scrim/35">
            <span className="flex h-16 w-16 items-center justify-center rounded-3xl bg-surface-container-high text-primary shadow-elevation-3">
              <Loader2 className="h-8 w-8 animate-spin" />
            </span>
          </div>
        </>
      )}

      {/* Center M3 Expressive Play FAB when paused */}
      {!playing && !buffering && (
        <button
          type="button"
          onClick={togglePlay}
          aria-label="Play video"
          className="m3-state-layer absolute inset-0 m-auto flex h-18 w-18 items-center justify-center rounded-3xl bg-primary text-on-primary shadow-elevation-4 transition-all duration-250 hover:scale-105 hover:rounded-full active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
        >
          <Play className="h-8 w-8 translate-x-0.5 fill-current" />
        </button>
      )}

      {/* M3 Elevated Settings Menu (fixed bottom sheet on < sm mobile to avoid clipping in 193px frame; anchored inside player on sm+ & fullscreen) */}
      {showSettings && (
        <>
          {!isFullscreen && (
            <div
              onClick={() => setShowSettings(false)}
              aria-hidden="true"
              className="fixed inset-0 z-40 bg-scrim/45 sm:hidden"
            />
          )}
          <div
            role="dialog"
            aria-label="Player Settings"
            className={cn(
              "overflow-y-auto rounded-3xl bg-surface-container-high p-2.5 text-on-surface shadow-elevation-5 ring-1 ring-outline-variant",
              isFullscreen
                ? "absolute right-4 bottom-16 z-50 w-72 max-w-[calc(100vw-2rem)] max-h-[calc(100%-5rem)]"
                : "fixed inset-x-4 bottom-24 z-50 max-h-[60vh] sm:absolute sm:inset-auto sm:right-4 sm:bottom-16 sm:z-30 sm:w-72 sm:max-h-[calc(100%-5rem)]"
            )}
          >
            {settingsTab === "main" && (
              <div className="space-y-1">
                {qualityLevels.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setSettingsTab("quality")}
                    className="m3-state-layer flex w-full items-center justify-between rounded-lg px-3 py-2.5 text-left m3-body-medium transition-colors hover:bg-surface-container-highest"
                  >
                    <span className="m3-label-large text-on-surface">
                      Quality
                    </span>
                    <span className="inline-flex items-center gap-1 m3-label-large text-primary">
                      {selectedQuality === -1
                        ? "Auto"
                        : qualityLevels[selectedQuality]?.label ?? "Auto"}
                      <ChevronRight className="h-3.5 w-3.5" />
                    </span>
                  </button>
                )}
                {audioTracks.length > 1 && (
                  <button
                    type="button"
                    onClick={() => setSettingsTab("audio")}
                    className="m3-state-layer flex w-full items-center justify-between rounded-lg px-3 py-2.5 text-left m3-body-medium transition-colors hover:bg-surface-container-highest"
                  >
                    <span className="m3-label-large text-on-surface">
                      Audio
                    </span>
                    <span className="inline-flex max-w-[120px] items-center gap-1 truncate m3-label-large text-primary">
                      {audioTracks[selectedAudioTrack]?.name ?? "Default"}
                      <ChevronRight className="h-3.5 w-3.5 shrink-0" />
                    </span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setSettingsTab("speed")}
                  className="m3-state-layer flex w-full items-center justify-between rounded-lg px-3 py-2.5 text-left m3-body-medium transition-colors hover:bg-surface-container-highest"
                >
                  <span className="m3-label-large text-on-surface">
                    Playback Speed
                  </span>
                  <span className="inline-flex items-center gap-1 font-mono m3-label-large tabular-nums text-primary">
                    {playbackRate}x
                    <ChevronRight className="h-3.5 w-3.5" />
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => setSettingsTab("captions")}
                  className="m3-state-layer flex w-full items-center justify-between rounded-lg px-3 py-2.5 text-left m3-body-medium transition-colors hover:bg-surface-container-highest"
                >
                  <span className="m3-label-large text-on-surface">
                    Captions
                  </span>
                  <span className="inline-flex max-w-[120px] items-center gap-1 truncate m3-label-large text-primary">
                    {activeSubIdx >= 0
                      ? subtitles[activeSubIdx]?.label
                      : "Off"}
                    <ChevronRight className="h-3.5 w-3.5 shrink-0" />
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => setLoop((prev) => !prev)}
                  className="m3-state-layer flex w-full items-center justify-between rounded-lg px-3 py-2.5 text-left m3-body-medium transition-colors hover:bg-surface-container-highest"
                >
                  <span className="m3-label-large text-on-surface">
                    Loop Video
                  </span>
                  <span
                    className={cn(
                      "rounded-full px-2.5 py-0.5 m3-label-small",
                      loop
                        ? "bg-primary-container text-on-primary-container"
                        : "bg-surface-container text-on-surface-variant"
                    )}
                  >
                    {loop ? "On" : "Off"}
                  </span>
                </button>
              </div>
            )}

            {settingsTab === "quality" && (
              <div className="space-y-1">
                <button
                  type="button"
                  onClick={() => setSettingsTab("main")}
                  className="mb-1 flex w-full items-center gap-1.5 border-b border-outline-variant px-2.5 py-2 m3-label-large text-on-surface-variant hover:text-on-surface"
                >
                  <ChevronLeft className="h-4 w-4" />
                  Quality
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedQuality(-1);
                    if (hlsRef.current) hlsRef.current.currentLevel = -1;
                    setSettingsTab("main");
                  }}
                  className={cn(
                    "m3-state-layer flex w-full items-center justify-between rounded-lg px-3 py-2 m3-body-medium transition-colors",
                    selectedQuality === -1
                      ? "bg-primary-container text-on-primary-container"
                      : "hover:bg-surface-container-highest"
                  )}
                >
                  <span>Auto (ABR)</span>
                  {selectedQuality === -1 && <Check className="h-4 w-4" />}
                </button>
                {qualityLevels.map((lvl) => (
                  <button
                    key={lvl.index}
                    type="button"
                    onClick={() => {
                      setSelectedQuality(lvl.index);
                      if (hlsRef.current) hlsRef.current.currentLevel = lvl.index;
                      setSettingsTab("main");
                    }}
                    className={cn(
                      "m3-state-layer flex w-full items-center justify-between rounded-lg px-3 py-2 m3-body-medium transition-colors",
                      selectedQuality === lvl.index
                        ? "bg-primary-container text-on-primary-container"
                        : "hover:bg-surface-container-highest"
                    )}
                  >
                    <span>{lvl.label}</span>
                    {selectedQuality === lvl.index && (
                      <Check className="h-4 w-4" />
                    )}
                  </button>
                ))}
              </div>
            )}

            {settingsTab === "audio" && (
              <div className="space-y-1">
                <button
                  type="button"
                  onClick={() => setSettingsTab("main")}
                  className="mb-1 flex w-full items-center gap-1.5 border-b border-outline-variant px-2.5 py-2 m3-label-large text-on-surface-variant hover:text-on-surface"
                >
                  <ChevronLeft className="h-4 w-4" />
                  Audio Track
                </button>
                {audioTracks.map((track) => (
                  <button
                    key={track.id}
                    type="button"
                    onClick={() => {
                      setSelectedAudioTrack(track.id);
                      if (hlsRef.current) hlsRef.current.audioTrack = track.id;
                      setSettingsTab("main");
                    }}
                    className={cn(
                      "m3-state-layer flex w-full items-center justify-between rounded-lg px-3 py-2 m3-body-medium transition-colors",
                      selectedAudioTrack === track.id
                        ? "bg-primary-container text-on-primary-container"
                        : "hover:bg-surface-container-highest"
                    )}
                  >
                    <span className="truncate">{track.name}</span>
                    {selectedAudioTrack === track.id && (
                      <Check className="h-4 w-4 shrink-0" />
                    )}
                  </button>
                ))}
              </div>
            )}

            {settingsTab === "speed" && (
              <div className="space-y-1">
                <button
                  type="button"
                  onClick={() => setSettingsTab("main")}
                  className="mb-1 flex w-full items-center gap-1.5 border-b border-outline-variant px-2.5 py-2 m3-label-large text-on-surface-variant hover:text-on-surface"
                >
                  <ChevronLeft className="h-4 w-4" />
                  Playback Speed
                </button>
                {[0.5, 0.75, 1, 1.25, 1.5, 2].map((rate) => {
                  const active = playbackRate === rate;
                  return (
                    <button
                      key={rate}
                      type="button"
                      onClick={() => {
                        setPlaybackRate(rate);
                        setSettingsTab("main");
                      }}
                      className={cn(
                        "m3-state-layer flex w-full items-center justify-between rounded-lg px-3 py-2 text-left m3-body-medium transition-colors",
                        active
                          ? "bg-secondary-container text-on-secondary-container"
                          : "text-on-surface hover:bg-surface-container-highest"
                      )}
                    >
                      <span>{rate === 1 ? "Normal (1x)" : `${rate}x`}</span>
                      {active && <Check className="h-4 w-4 text-primary" />}
                    </button>
                  );
                })}
              </div>
            )}

            {settingsTab === "captions" && (
              <div className="space-y-2.5">
                <button
                  type="button"
                  onClick={() => setSettingsTab("main")}
                  className="flex w-full items-center gap-1.5 border-b border-outline-variant px-2.5 py-2 m3-label-large text-on-surface-variant hover:text-on-surface"
                >
                  <ChevronLeft className="h-4 w-4" />
                  Captions
                </button>

                <div className="max-h-36 space-y-0.5 overflow-y-auto">
                  <button
                    type="button"
                    onClick={() => setActiveSubIdx(-1)}
                    className={cn(
                      "m3-state-layer flex w-full items-center justify-between rounded-lg px-3 py-2 text-left m3-body-medium transition-colors",
                      activeSubIdx === -1
                        ? "bg-secondary-container text-on-secondary-container"
                        : "text-on-surface hover:bg-surface-container-highest"
                    )}
                  >
                    <span>Off</span>
                    {activeSubIdx === -1 && (
                      <Check className="h-4 w-4 text-primary" />
                    )}
                  </button>
                  {subtitles.map((sub, idx) => {
                    const active = activeSubIdx === idx;
                    return (
                      <button
                        key={`${sub.label}-${idx}`}
                        type="button"
                        onClick={() => setActiveSubIdx(idx)}
                        className={cn(
                          "m3-state-layer flex w-full items-center justify-between rounded-lg px-3 py-2 text-left m3-body-medium transition-colors",
                          active
                            ? "bg-secondary-container text-on-secondary-container"
                            : "text-on-surface hover:bg-surface-container-highest"
                        )}
                      >
                        <span className="truncate">{sub.label}</span>
                        {active && (
                          <Check className="h-4 w-4 shrink-0 text-primary" />
                        )}
                      </button>
                    );
                  })}
                </div>

                <div className="border-t border-outline-variant pt-2">
                  <p className="px-2 pb-1.5 m3-label-small text-on-surface-variant">
                    Caption Size
                  </p>
                  <div className="grid grid-cols-3 gap-1.5 px-1">
                    {(["sm", "md", "lg"] as const).map((sz) => (
                      <button
                        key={sz}
                        type="button"
                        onClick={() => setSubSize(sz)}
                        className={cn(
                          "m3-state-layer rounded-sm py-1.5 m3-label-small uppercase transition-colors",
                          subSize === sz
                            ? "bg-secondary-container text-on-secondary-container"
                            : "bg-surface-container text-on-surface-variant hover:text-on-surface"
                        )}
                      >
                        {sz}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="border-t border-outline-variant pt-2">
                  <p className="px-2 pb-1.5 m3-label-small text-on-surface-variant">
                    Background Style
                  </p>
                  <div className="grid grid-cols-3 gap-1.5 px-1">
                    {(["shadow", "box", "opaque"] as const).map((bg) => (
                      <button
                        key={bg}
                        type="button"
                        onClick={() => setSubBg(bg)}
                        className={cn(
                          "m3-state-layer rounded-sm py-1.5 m3-label-small capitalize transition-colors",
                          subBg === bg
                            ? "bg-secondary-container text-on-secondary-container"
                            : "bg-surface-container text-on-surface-variant hover:text-on-surface"
                        )}
                      >
                        {bg}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>
        </>
      )}

      {/* Controls Overlay */}
      <div
        className={`absolute inset-x-0 bottom-0 bg-gradient-to-t from-scrim/90 via-scrim/55 to-transparent px-3 pt-12 pb-3 sm:px-4 sm:pb-3.5 transition-opacity duration-300 ${
          showControls ? "opacity-100" : "opacity-0"
        }`}
      >
        {/* M3 Expressive Seekbar (wavy while playing) */}
        <Slider
          value={[currentTime]}
          max={duration || 100}
          step={1}
          wavy={playing && !buffering}
          onValueChange={(val) => {
            const next = Array.isArray(val) ? val[0] : val;
            if (videoRef.current && Number.isFinite(next)) {
              videoRef.current.currentTime = next;
              setCurrentTime(next);
            }
          }}
          className="mb-2 cursor-pointer"
        />

        <div className="flex items-center justify-between gap-2 sm:gap-3">
          <div className="flex min-w-0 items-center gap-1 sm:gap-1.5">
            <button
              type="button"
              onClick={() => skipBy(-10)}
              className="m3-state-layer hidden h-9 w-9 items-center justify-center rounded-full text-white transition-colors hover:bg-white/15 hover:text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary sm:flex"
              aria-label="Skip back 10 seconds"
              title="Skip back 10s"
            >
              <RotateCcw className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={togglePlay}
              className="m3-state-layer flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary text-on-primary shadow-elevation-1 transition-transform hover:scale-105 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
              aria-label={playing ? "Pause" : "Play"}
            >
              {playing ? (
                <Pause className="h-4.5 w-4.5" />
              ) : (
                <Play className="h-4.5 w-4.5 translate-x-0.5 fill-current" />
              )}
            </button>

            <button
              type="button"
              onClick={() => skipBy(10)}
              className="m3-state-layer hidden h-9 w-9 items-center justify-center rounded-full text-white transition-colors hover:bg-white/15 hover:text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary sm:flex"
              aria-label="Skip ahead 10 seconds"
              title="Skip ahead 10s"
            >
              <RotateCw className="h-4 w-4" />
            </button>

            <div className="flex items-center gap-2 sm:ml-1">
              <button
                type="button"
                onClick={toggleMute}
                className="m3-state-layer flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-white transition-colors hover:bg-white/15 hover:text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                aria-label={muted ? "Unmute" : "Mute"}
              >
                {muted || volume === 0 ? (
                  <VolumeX className="h-4 w-4" />
                ) : (
                  <Volume2 className="h-4 w-4" />
                )}
              </button>
              <div className="hidden w-20 sm:block">
                <Slider
                  value={[muted ? 0 : volume * 100]}
                  max={100}
                  step={1}
                  wavy={!muted && volume > 0}
                  onValueChange={(val) => {
                    const v = (Array.isArray(val) ? val[0] : val) / 100;
                    if (videoRef.current) {
                      videoRef.current.volume = v;
                      videoRef.current.muted = v === 0;
                    }
                    setVolume(v);
                    setMuted(v === 0);
                  }}
                />
              </div>
            </div>

            <span className="ml-1 truncate font-mono m3-label-medium tabular-nums text-white sm:ml-2">
              {formatTime(currentTime)} / {formatTime(duration)}
            </span>
          </div>

          <div className="relative flex shrink-0 items-center gap-1 sm:gap-1.5">
            {/* M3 Filter Chip Subtitle Cycler */}
            {subtitles.length > 0 && (
              <button
                type="button"
                onClick={() =>
                  setActiveSubIdx((prev) =>
                    prev + 1 >= subtitles.length ? -1 : prev + 1
                  )
                }
                aria-label="Cycle Subtitles"
                className={cn(
                  "m3-state-layer inline-flex h-9 w-9 items-center justify-center gap-1.5 rounded-sm m3-label-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary sm:w-auto sm:px-3",
                  activeSubIdx >= 0
                    ? "bg-primary-container text-on-primary-container"
                    : "bg-surface-container-high text-on-surface ring-1 ring-outline hover:bg-surface-container-highest"
                )}
                title="Cycle Subtitles"
              >
                <Captions className="h-4 w-4 shrink-0" />
                <span className="hidden max-w-[90px] truncate sm:inline">
                  {activeSubIdx >= 0 ? subtitles[activeSubIdx].label : "CC Off"}
                </span>
              </button>
            )}

            <button
              type="button"
              onClick={() => {
                setSettingsTab("main");
                setShowSettings((prev) => !prev);
              }}
              className={cn(
                "m3-state-layer flex h-9 w-9 items-center justify-center rounded-full transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary",
                showSettings
                  ? "bg-primary-container text-on-primary-container"
                  : "text-white hover:bg-white/15 hover:text-primary"
              )}
              aria-label="Player Settings"
              title="Settings"
            >
              <Settings className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={togglePiP}
              className="m3-state-layer hidden h-9 w-9 items-center justify-center rounded-full text-white transition-colors hover:bg-white/15 hover:text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary sm:inline-flex"
              aria-label="Picture in Picture"
              title="Picture in Picture"
            >
              <PictureInPicture2 className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={toggleFullscreen}
              className="m3-state-layer flex h-9 w-9 items-center justify-center rounded-full text-white transition-colors hover:bg-white/15 hover:text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
              aria-label="Toggle Fullscreen"
            >
              {isFullscreen ? (
                <Minimize className="h-4 w-4" />
              ) : (
                <Maximize className="h-4 w-4" />
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
