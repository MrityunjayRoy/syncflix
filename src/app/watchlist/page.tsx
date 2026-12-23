"use client";

import * as React from "react";
import Link from "next/link";
import Image from "next/image";
import { Bookmark, Play, Star, Trash2 } from "lucide-react";
import { toggleWatchlist } from "@/lib/storage";
import { useWatchlist } from "@/lib/use-storage";
import { tmdbPoster } from "@/lib/tmdb";
import { ContinueWatchingRail } from "@/components/media/continue-watching-rail";
import { Button } from "@/components/ui/button";

export default function WatchlistPage() {
  const items = useWatchlist();

  return (
    <div className="mx-auto max-w-[1440px] px-4 pt-28 pb-16 sm:px-8">
      <div className="mb-8 border-b border-white/8 pb-6">
        <div className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-widest text-accent">
          <Bookmark className="h-3.5 w-3.5" />
          Personal Library
        </div>
        <h1 className="mt-2 font-heading text-4xl font-bold tracking-tight sm:text-5xl">
          Watchlist
        </h1>
      </div>

      <ContinueWatchingRail />

      {items.length === 0 ? (
        <div className="mt-10 flex flex-col items-center justify-center rounded-2xl border border-white/8 bg-white/[0.02] px-6 py-20 text-center">
          <Bookmark className="mb-3 h-8 w-8 text-muted-foreground/50" />
          <p className="font-heading text-lg font-semibold">
            Your watchlist is empty
          </p>
          <p className="mt-1 max-w-sm text-xs text-muted-foreground">
            Bookmark films and series across the catalog to build your personal
            screening queue.
          </p>
          <Button
            render={<Link href="/browse" />}
            className="mt-6 rounded-full bg-accent text-accent-foreground"
          >
            Browse Catalog
          </Button>
        </div>
      ) : (
        <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 sm:gap-3.5">
          {items.map((item) => {
            const poster = tmdbPoster(item.posterPath, "w500");
            return (
              <div key={`${item.mediaType}-${item.id}`} className="group flex flex-col">
                <Link
                  href={`/${item.mediaType}/${item.id}`}
                  className="relative aspect-[2/3] overflow-hidden rounded-xl border border-white/8 bg-[#0e0e14] transition-all group-hover:border-accent/40"
                >
                  {poster && (
                    <Image
                      src={poster}
                      alt={item.title}
                      fill
                      sizes="220px"
                      className="object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-transparent to-transparent" />

                  {item.voteAverage > 0 && (
                    <div className="absolute top-2.5 left-2.5 inline-flex items-center gap-1 rounded-full border border-white/10 bg-black/65 px-2 py-0.5 font-mono text-[10px] text-accent backdrop-blur-md">
                      <Star className="h-2.5 w-2.5 fill-accent text-accent" />
                      {item.voteAverage.toFixed(1)}
                    </div>
                  )}

                  <button
                    type="button"
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      toggleWatchlist(item);
                    }}
                    className="absolute top-2.5 right-2.5 flex h-7 w-7 items-center justify-center rounded-full border border-white/15 bg-black/65 text-white/80 opacity-0 backdrop-blur-md transition-opacity hover:text-rose-400 group-hover:opacity-100"
                    aria-label="Remove from watchlist"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>

                  <div className="absolute inset-x-3 bottom-3 flex items-center justify-between opacity-0 transition-opacity group-hover:opacity-100">
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-accent px-3 py-1 text-[11px] font-semibold text-accent-foreground">
                      <Play className="h-3 w-3 fill-current" />
                      Watch
                    </span>
                  </div>
                </Link>
                <div className="mt-2.5 space-y-0.5">
                  <Link
                    href={`/${item.mediaType}/${item.id}`}
                    className="block truncate text-sm font-medium text-foreground group-hover:text-accent"
                  >
                    {item.title}
                  </Link>
                  <p className="font-mono text-[11px] text-muted-foreground">
                    {item.year} • {item.mediaType === "movie" ? "Film" : "Series"}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
