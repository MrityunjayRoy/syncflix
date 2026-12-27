"use client";

import * as React from "react";
import Link from "next/link";
import Image from "next/image";
import { Bookmark, Check, Play, Star } from "lucide-react";
import type { MediaItem, MediaType } from "@/lib/types";
import {
  getMediaTitle,
  getMediaType,
  getMediaYear,
  tmdbPoster,
} from "@/lib/tmdb";
import { toggleWatchlist } from "@/lib/storage";
import { useIsInWatchlist } from "@/lib/use-storage";
import { cn } from "@/lib/utils";

interface MediaCardProps {
  item: MediaItem;
  forcedType?: MediaType;
  index?: number;
}

export function MediaCard({ item, forcedType }: MediaCardProps) {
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
    <div className="group relative flex flex-col">
      <Link
        href={`/${type}/${item.id}`}
        className="relative aspect-[2/3] w-full overflow-hidden rounded-lg bg-surface-container-low shadow-elevation-1 ring-1 ring-outline-variant transition-[box-shadow,ring-color] duration-250 group-hover:shadow-elevation-3 group-hover:ring-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
      >
        {poster ? (
          <>
            {!loaded && (
              <div className="absolute inset-0 animate-pulse bg-surface-container-high" />
            )}
            <Image
              src={poster}
              alt={title}
              fill
              sizes="(max-width: 640px) 50vw, (max-width: 1024px) 25vw, 175px"
              onLoad={() => setLoaded(true)}
              className={`object-cover transition-opacity duration-300 ${
                loaded ? "opacity-100" : "opacity-0"
              }`}
            />
          </>
        ) : (
          <div className="flex h-full w-full items-center justify-center bg-surface-container p-4 text-center m3-body-small text-on-surface-variant">
            {title}
          </div>
        )}

        {/* Tonal Scrim on Hover */}
        <div className="absolute inset-0 bg-gradient-to-t from-scrim/85 via-scrim/15 to-transparent opacity-60 transition-opacity duration-250 group-hover:opacity-90" />

        {/* Top-left M3 Rating Chip */}
        {item.vote_average > 0 && (
          <div className="absolute top-2.5 left-2.5 inline-flex items-center gap-1 rounded-sm bg-surface-container-high px-2 py-0.5 m3-label-small tabular-nums text-on-surface opacity-100 shadow-elevation-1 ring-1 ring-outline-variant transition-opacity duration-200 sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100">
            <Star className="h-3 w-3 fill-primary text-primary" />
            {item.vote_average.toFixed(1)}
          </div>
        )}

        {/* Top-right M3 Morphing Watchlist Button */}
        <button
          type="button"
          onClick={handleToggleWatchlist}
          aria-label={saved ? "Remove from watchlist" : "Add to watchlist"}
          aria-pressed={saved}
          className={cn(
            "m3-state-layer absolute top-2.5 right-2.5 flex h-9 w-9 items-center justify-center shadow-elevation-1 transition-all duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary",
            saved
              ? "rounded-lg bg-primary-container text-on-primary-container opacity-100"
              : "rounded-full bg-surface-container-high text-on-surface ring-1 ring-outline opacity-100 sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100 focus-visible:opacity-100"
          )}
        >
          {saved ? (
            <Check className="h-4 w-4" />
          ) : (
            <Bookmark className="h-4 w-4" />
          )}
        </button>

        {/* Bottom M3 Filled Play Pill & Media Type Badge */}
        <div className="absolute inset-x-2.5 bottom-2.5 flex items-center justify-between transition-all duration-200 sm:translate-y-1.5 sm:opacity-0 sm:group-hover:translate-y-0 sm:group-hover:opacity-100 sm:group-focus-within:translate-y-0 sm:group-focus-within:opacity-100">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-primary px-3 py-1 m3-label-small text-on-primary shadow-elevation-2">
            <Play className="h-3 w-3 fill-current" />
            Watch
          </span>
          <span className="rounded-sm bg-secondary-container px-2 py-0.5 m3-label-small uppercase text-on-secondary-container">
            {type === "movie" ? "Film" : "TV"}
          </span>
        </div>
      </Link>

      <div className="mt-2 px-1">
        <Link
          href={`/${type}/${item.id}`}
          className="block truncate m3-title-small text-on-surface transition-colors group-hover:text-primary"
        >
          {title}
        </Link>
        {year && (
          <p className="mt-0.5 m3-body-small tabular-nums text-on-surface-variant">
            {year}
          </p>
        )}
      </div>
    </div>
  );
}
