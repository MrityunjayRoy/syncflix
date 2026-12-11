"use client";

import * as React from "react";
import { usePathname } from "next/navigation";
import Hls from "hls.js";
import {
  Captions,
  Loader2,
  Maximize,
  Minimize,
  Pause,
  Play,
  Volume2,
  VolumeX,
} from "lucide-react";
import type { Source, Subtitle } from "@/lib/types";
import { Slider } from "@/components/ui/slider";

interface VideoPlayerProps {
  source: Source | null;
  subtitles: Subtitle[];
  posterUrl?: string | null;
  onProgress?: (currentTime: number, duration: number) => void;
  onStreamError?: (message: string) => void;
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
  onProgress,
  onStreamError,
}: VideoPlayerProps) {
  const containerRef = React.useRef<HTMLDivElement>(null);
  const pathname = usePathname();
  const mountPathRef = React.useRef(pathname);
  const isRouteActive = pathname === mountPathRef.current;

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
  const [activeSubIdx, setActiveSubIdx] = React.useState<number>(-1);
  const [subBlobUrl, setSubBlobUrl] = React.useState<string | null>(null);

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

  // Stop playback immediately if route changes (even when Next.js keeps component cached) or page hides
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
    const video = videoRef.current;
    if (!video || !source || source.type === "embed" || !isRouteActive) return;

    if (hlsRef.current) {
      hlsRef.current.destroy();
      hlsRef.current = null;
    }

    const isHls =
      source.type === "hls" || source.url.toLowerCase().includes(".m3u8");

    if (isHls && Hls.isSupported()) {
      const hls = new Hls({
        enableWorker: true,
        lowLatencyMode: false,
      });
      hlsRef.current = hls;
      hls.loadSource(source.url);
      hls.attachMedia(video);
      hls.on(Hls.Events.MANIFEST_PARSED, () => {
        setBuffering(false);
        video.play().catch(() => {});
      });
      hls.on(Hls.Events.ERROR, (_event, data) => {
        if (data.fatal) {
          setBuffering(false);
          onStreamError?.(
            `HLS playback error (${data.details}). Try switching provider.`
          );
        }
      });
    } else {
      video.src = source.url;
      video.load();
      video.play().catch(() => {});
    }

    return () => {
      if (hlsRef.current) {
        hlsRef.current.destroy();
        hlsRef.current = null;
      }
      video.pause();
      video.removeAttribute("src");
      video.load();
    };
  }, [source, onStreamError, isRouteActive]);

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

  if (!source) {
    return (
      <div className="relative flex aspect-video w-full items-center justify-center overflow-hidden rounded-2xl border border-white/10 bg-[#09090d]">
        <div className="text-center space-y-2">
          <Loader2 className="mx-auto h-7 w-7 animate-spin text-accent" />
          <p className="font-mono text-xs uppercase tracking-widest text-muted-foreground">
            Resolving stream sources...
          </p>
        </div>
      </div>
    );
  }

  if (source.type === "embed") {
    return (
      <div className="relative aspect-video w-full overflow-hidden rounded-2xl border border-white/10 bg-black">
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
      className="group relative aspect-video w-full overflow-hidden rounded-2xl border border-white/10 bg-black select-none"
    >
      <video
        ref={videoRef}
        poster={posterUrl ?? undefined}
        playsInline
        crossOrigin="anonymous"
        onClick={togglePlay}
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onWaiting={() => setBuffering(true)}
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

      {/* Buffering Indicator */}
      {buffering && (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-black/35">
          <Loader2 className="h-10 w-10 animate-spin text-accent" />
        </div>
      )}

      {/* Center Play Button when paused */}
      {!playing && !buffering && (
        <button
          type="button"
          onClick={togglePlay}
          aria-label="Play video"
          className="absolute inset-0 m-auto flex h-16 w-16 items-center justify-center rounded-full border border-white/20 bg-black/60 text-accent backdrop-blur-md transition-transform hover:scale-110"
        >
          <Play className="h-7 w-7 fill-current translate-x-0.5" />
        </button>
      )}

      {/* Controls Overlay */}
      <div
        className={`absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/90 via-black/55 to-transparent px-4 pt-12 pb-3.5 transition-opacity duration-300 ${
          showControls ? "opacity-100" : "opacity-0"
        }`}
      >
        {/* Seekbar */}
        <Slider
          value={[currentTime]}
          max={duration || 100}
          step={1}
          onValueChange={(val) => {
            const next = Array.isArray(val) ? val[0] : val;
            if (videoRef.current && Number.isFinite(next)) {
              videoRef.current.currentTime = next;
              setCurrentTime(next);
            }
          }}
          className="mb-3 cursor-pointer"
        />

        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={togglePlay}
              className="text-foreground transition-colors hover:text-accent"
              aria-label={playing ? "Pause" : "Play"}
            >
              {playing ? (
                <Pause className="h-5 w-5" />
              ) : (
                <Play className="h-5 w-5 fill-current" />
              )}
            </button>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={toggleMute}
                className="text-foreground transition-colors hover:text-accent"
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

            <span className="font-mono text-[11px] text-white/80">
              {formatTime(currentTime)} / {formatTime(duration)}
            </span>
          </div>

          <div className="flex items-center gap-3">
            {/* Subtitle cycler */}
            {subtitles.length > 0 && (
              <button
                type="button"
                onClick={() =>
                  setActiveSubIdx((prev) =>
                    prev + 1 >= subtitles.length ? -1 : prev + 1
                  )
                }
                className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 font-mono text-[10px] transition-colors ${
                  activeSubIdx >= 0
                    ? "border-accent/60 bg-accent/20 text-accent"
                    : "border-white/15 bg-white/5 text-white/75 hover:text-white"
                }`}
                title="Cycle Subtitles"
              >
                <Captions className="h-3.5 w-3.5" />
                {activeSubIdx >= 0 ? subtitles[activeSubIdx].label : "CC Off"}
              </button>
            )}

            <button
              type="button"
              onClick={toggleFullscreen}
              className="text-foreground transition-colors hover:text-accent"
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
