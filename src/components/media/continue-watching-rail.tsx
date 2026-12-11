"use client";

import * as React from "react";
import Link from "next/link";
import Image from "next/image";
import { Play, X } from "lucide-react";
import { removeWatchHistory } from "@/lib/storage";
import { useWatchHistory } from "@/lib/use-storage";
import { tmdbBackdrop } from "@/lib/tmdb";

export function ContinueWatchingRail() {
  const items = useWatchHistory();

  if (items.length === 0) return null;

  return (
    <section className="mx-auto max-w-[1440px] px-4 pt-10 pb-4 sm:px-8">
      <div className="mb-5 flex items-end justify-between border-b border-white/8 pb-3">
        <div>
          <div className="flex items-center gap-2">
            <span className="font-mono text-[11px] tracking-widest text-accent">
              00
            </span>
            <span className="h-px w-6 bg-white/15" />
            <span className="font-mono text-[11px] uppercase tracking-widest text-muted-foreground">
              Resume Playback
            </span>
          </div>
          <h2 className="font-heading text-2xl font-bold tracking-tight">
            Continue Watching
          </h2>
        </div>
      </div>

      <div className="no-scrollbar flex gap-4 overflow-x-auto pb-2">
        {items.map((item) => {
          const pct =
            item.duration > 0
              ? Math.min(100, Math.max(4, (item.progress / item.duration) * 100))
              : 15;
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
                className="relative block aspect-video overflow-hidden rounded-xl border border-white/10 bg-[#0e0e14] transition-all group-hover:border-accent/40"
              >
                {img && (
                  <Image
                    src={img}
                    alt={item.title}
                    fill
                    sizes="310px"
                    className="object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/25 to-transparent" />

                <button
                  type="button"
                  onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    removeWatchHistory(item.id, item.mediaType);
                  }}
                  aria-label="Remove from history"
                  className="absolute top-2 right-2 flex h-6 w-6 items-center justify-center rounded-full bg-black/70 text-white/70 opacity-0 backdrop-blur-md transition-opacity hover:text-white group-hover:opacity-100"
                >
                  <X className="h-3.5 w-3.5" />
                </button>

                <div className="absolute inset-x-3 bottom-3 flex items-end justify-between gap-2">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-foreground">
                      {item.title}
                    </p>
                    {item.mediaType === "tv" && item.season && item.episode && (
                      <p className="font-mono text-[11px] text-accent">
                        S{String(item.season).padStart(2, "0")} · E
                        {String(item.episode).padStart(2, "0")}
                      </p>
                    )}
                  </div>
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-accent text-accent-foreground shadow-lg">
                    <Play className="h-3.5 w-3.5 fill-current" />
                  </span>
                </div>

                {/* Progress Bar */}
                <div className="absolute inset-x-0 bottom-0 h-1 bg-white/15">
                  <div
                    className="h-full bg-accent"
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
