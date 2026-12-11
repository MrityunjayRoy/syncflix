"use client";

import * as React from "react";
import Link from "next/link";
import Image from "next/image";
import { Bookmark, Check, Play, Star } from "lucide-react";
import type { MediaItem, MediaType } from "@/lib/types";
import { getMediaTitle, getMediaType, getMediaYear, tmdbPoster } from "@/lib/tmdb";
import { toggleWatchlist } from "@/lib/storage";
import { useIsInWatchlist } from "@/lib/use-storage";

interface MediaCardProps {
  item: MediaItem;
  forcedType?: MediaType;
  index?: number;
}

export function MediaCard({ item, forcedType, index = 0 }: MediaCardProps) {
  const type = forcedType ?? getMediaType(item);
  const title = getMediaTitle(item);
  const year = getMediaYear(item);
  const poster = tmdbPoster(item.poster_path, "w500");
  const saved = useIsInWatchlist(item.id, type);
  const [loaded, setLoaded] = React.useState(false);

  const handleToggleWatchlist = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    toggleWatchlist({
      id: item.id,
      mediaType: type,
      title,
      posterPath: item.poster_path,
      backdropPath: item.backdrop_path,
      voteAverage: item.vote_average,
      year,
    });
  };

  return (
    <div className="group relative flex flex-col transition-transform duration-300 ease-in hover:-translate-y-1.5">
      <Link
        href={`/${type}/${item.id}`}
        className="relative aspect-[2/3] w-full overflow-hidden rounded-xl border border-white/8 bg-[#0e0e14] transition-[border-color,box-shadow] duration-300 group-hover:border-accent/40 group-hover:shadow-[0_16px_40px_-12px_rgba(255,255,255,0.14)]"
      >
        {poster ? (
          <>
            {!loaded && (
              <div className="absolute inset-0 animate-pulse bg-white/[0.06]" />
            )}
            <Image
              src={poster}
              alt={title}
              fill
              sizes="(max-width: 640px) 33vw, (max-width: 1024px) 20vw, 175px"
              onLoad={() => setLoaded(true)}
              className={`object-cover transition-opacity duration-300 ${
                loaded ? "opacity-100" : "opacity-0"
              }`}
            />
          </>
        ) : (
          <div className="flex h-full w-full items-center justify-center bg-white/[0.03] p-4 text-center text-xs text-muted-foreground">
            {title}
          </div>
        )}

        {/* Cinematic Gradient Overlay */}
        <div className="absolute inset-0 bg-gradient-to-t from-[#060608] via-black/10 to-transparent opacity-60 transition-opacity duration-300 group-hover:opacity-90" />

        {/* Top-left rating */}
        {item.vote_average > 0 && (
          <div className="absolute top-2.5 left-2.5 inline-flex items-center gap-1 rounded-full border border-white/10 bg-black/65 px-2 py-0.5 font-sans text-[11px] font-medium text-white opacity-0 backdrop-blur-md transition-opacity duration-300 group-hover:opacity-100">
            <Star className="h-2.5 w-2.5 fill-yellow-400 text-yellow-400" />
            {item.vote_average.toFixed(1)}
          </div>
        )}

        {/* Top-right watchlist toggle */}
        <button
          type="button"
          onClick={handleToggleWatchlist}
          aria-label={saved ? "Remove from watchlist" : "Add to watchlist"}
          className="absolute top-2.5 right-2.5 flex h-7 w-7 items-center justify-center rounded-full border border-white/15 bg-black/65 text-foreground opacity-0 backdrop-blur-md transition-all duration-300 hover:border-accent hover:text-accent group-hover:opacity-100"
        >
          {saved ? (
            <Check className="h-3.5 w-3.5 text-accent" />
          ) : (
            <Bookmark className="h-3.5 w-3.5" />
          )}
        </button>

        {/* Bottom Play Pill on Hover */}
        <div className="absolute inset-x-3 bottom-3 flex items-center justify-between opacity-0 translate-y-2 transition-all duration-300 group-hover:opacity-100 group-hover:translate-y-0">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-accent px-3 py-1 text-[11px] font-semibold text-accent-foreground shadow-lg">
            <Play className="h-3 w-3 fill-current" />
            Watch
          </span>
          <span className="rounded-full border border-white/15 bg-black/60 px-2 py-0.5 font-mono text-[10px] uppercase text-white/80 backdrop-blur-md">
            {type === "movie" ? "Film" : "TV"}
          </span>
        </div>
      </Link>

      <div className="mt-2 px-0.5">
        <Link
          href={`/${type}/${item.id}`}
          className="block truncate text-sm font-bold text-foreground transition-colors group-hover:text-accent"
        >
          {title}
        </Link>
      </div>
    </div>
  );
}
