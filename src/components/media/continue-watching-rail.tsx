"use client";

import * as React from "react";
import Link from "next/link";
import Image from "next/image";
import { Play, X } from "lucide-react";
import { removeWatchHistory } from "@/lib/storage";
import { useWatchHistory } from "@/lib/use-storage";
import { tmdbBackdrop } from "@/lib/tmdb";

function formatTimeLeft(progress: number, duration: number): string | null {
  if (!Number.isFinite(duration) || duration <= 0) return null;
  const safeProgress = Number.isFinite(progress) ? Math.max(0, progress) : 0;
  const remaining = Math.max(0, Math.round(duration - safeProgress));
  if (remaining < 60) {
    return `${remaining}s left`;
  }
  const totalMins = Math.ceil(remaining / 60);
  if (totalMins < 60) {
    return `${totalMins}m left`;
  }
  const hours = Math.floor(totalMins / 60);
  const mins = totalMins % 60;
  return mins > 0 ? `${hours}h ${mins}m left` : `${hours}h left`;
}

export function ContinueWatchingRail() {
  const items = useWatchHistory();

  if (items.length === 0) return null;

  return (
    <section className="mx-auto max-w-[1440px] px-4 pt-6 pb-3 sm:px-8">
      <div className="mb-3.5 flex items-center justify-between">
        <h2 className="m3-headline-small sm:m3-headline-medium text-on-surface">
          Continue Watching
        </h2>
      </div>

      <div className="no-scrollbar flex gap-3.5 overflow-x-auto pb-2">
        {items.map((item) => {
          const pct =
            item.duration > 0
              ? Math.min(100, Math.max(4, (item.progress / item.duration) * 100))
              : 15;
          const timeLeft = formatTimeLeft(item.progress, item.duration);
          const img = tmdbBackdrop(item.backdropPath, "w780");
          const href =
            item.mediaType === "tv" && item.season && item.episode
              ? `/watch/tv/${item.id}?s=${item.season}&e=${item.episode}`
              : `/watch/${item.mediaType}/${item.id}`;

          return (
            <div
              key={`${item.mediaType}-${item.id}`}
              className="group relative w-[270px] shrink-0 sm:w-[310px]"
            >
              <Link
                href={href}
                className="relative block aspect-video overflow-hidden rounded-lg bg-surface-container-low shadow-elevation-1 ring-1 ring-outline-variant transition-[box-shadow,ring-color] duration-250 group-hover:shadow-elevation-3 group-hover:ring-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
              >
                {img && (
                  <Image
                    src={img}
                    alt={item.title}
                    fill
                    sizes="310px"
                    className="object-cover"
                  />
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-scrim/90 via-scrim/30 to-transparent" />

                {/* M3 Dismiss Icon Button */}
                <button
                  type="button"
                  onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    removeWatchHistory(item.id, item.mediaType);
                  }}
                  aria-label="Remove from history"
                  className="m3-state-layer absolute top-2.5 right-2.5 flex h-8 w-8 items-center justify-center rounded-full bg-surface-container-high text-on-surface ring-1 ring-outline opacity-100 transition-opacity hover:bg-error-container hover:text-on-error-container sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100 focus-visible:opacity-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                >
                  <X className="h-3.5 w-3.5" />
                </button>

                <div className="absolute inset-x-3.5 bottom-5 flex items-end justify-between gap-2.5">
                  <div className="min-w-0 space-y-1">
                    {( (item.mediaType === "tv" && item.season && item.episode) || timeLeft ) && (
                      <div className="flex flex-wrap items-center gap-1.5">
                        {item.mediaType === "tv" && item.season && item.episode && (
                          <span className="inline-flex rounded-sm bg-primary-container px-2 py-0.5 font-mono m3-label-small tabular-nums text-on-primary-container">
                            S{String(item.season).padStart(2, "0")} · E
                            {String(item.episode).padStart(2, "0")}
                          </span>
                        )}
                        {timeLeft && (
                          <span className="inline-flex rounded-sm bg-surface-container-high/90 px-2 py-0.5 m3-label-small tabular-nums text-on-surface">
                            {timeLeft}
                          </span>
                        )}
                      </div>
                    )}
                    <p className="truncate m3-title-small text-white">
                      {item.title}
                    </p>
                  </div>
                  {/* M3 Play FAB */}
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary text-on-primary shadow-elevation-2">
                    <Play className="h-4 w-4 fill-current" />
                  </span>
                </div>

                {/* M3 Rounded Linear Progress Indicator */}
                <div className="absolute inset-x-3.5 bottom-2 h-1.5 overflow-hidden rounded-full bg-surface-container-highest">
                  <div
                    className="h-full rounded-full bg-primary transition-[width] duration-300"
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </Link>
            </div>
          );
        })}
      </div>
    </section>
  );
}
