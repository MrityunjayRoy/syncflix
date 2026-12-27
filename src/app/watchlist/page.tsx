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
import { Badge } from "@/components/ui/badge";

export default function WatchlistPage() {
  const items = useWatchlist();

  return (
    <div className="mx-auto max-w-[1440px] px-4 pt-24 pb-16 sm:px-8 sm:pt-28">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4 border-b border-outline-variant pb-6">
        <div className="space-y-2">
          <div className="flex items-center gap-2">
            <Badge variant="default" className="gap-1.5 rounded-sm px-2.5 m3-label-medium">
              <Bookmark className="h-3.5 w-3.5" />
              Personal Library
            </Badge>
            {items.length > 0 && (
              <Badge variant="tonal" className="rounded-full px-2.5 m3-label-medium tabular-nums">
                {items.length} saved
              </Badge>
            )}
          </div>
          <h1 className="m3-headline-large sm:m3-display-small text-on-surface">
            Watchlist
          </h1>
        </div>
      </div>

      <ContinueWatchingRail />

      {items.length === 0 ? (
        <div className="mt-8 flex flex-col items-center justify-center rounded-3xl border border-outline-variant bg-surface-container-low px-6 py-20 text-center shadow-elevation-1">
          <span className="mb-4 flex h-14 w-14 items-center justify-center rounded-lg bg-primary-container text-on-primary-container">
            <Bookmark className="h-6 w-6" />
          </span>
          <p className="m3-headline-small text-on-surface">
            Your watchlist is empty
          </p>
          <p className="mt-1.5 max-w-sm m3-body-medium text-on-surface-variant">
            Bookmark films and series across the catalog to build your personal
            screening queue.
          </p>
          <Button
            render={<Link href="/browse" />}
            variant="filled"
            size="lg"
            className="mt-6 rounded-full px-7"
          >
            Browse Catalog
          </Button>
        </div>
      ) : (
        <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 sm:gap-4">
          {items.map((item) => {
            const poster = tmdbPoster(item.posterPath, "w500");
            return (
              <div
                key={`${item.mediaType}-${item.id}`}
                className="group relative flex flex-col"
              >
                <div className="relative aspect-[2/3] overflow-hidden rounded-lg bg-surface-container-low shadow-elevation-1 ring-1 ring-outline-variant transition-[box-shadow,ring-color] duration-250 group-hover:shadow-elevation-3 group-hover:ring-primary">
                  <Link
                    href={`/${item.mediaType}/${item.id}`}
                    className="block h-full w-full"
                  >
                    {poster ? (
                      <Image
                        src={poster}
                        alt={item.title}
                        fill
                        sizes="(max-width: 640px) 50vw, (max-width: 1024px) 25vw, 220px"
                        className="object-cover"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center bg-surface-container p-4 text-center m3-body-small text-on-surface-variant">
                        {item.title}
                      </div>
                    )}
                    <div className="absolute inset-0 bg-gradient-to-t from-scrim/85 via-transparent to-transparent" />

                    {item.voteAverage > 0 && (
                      <div className="absolute top-2.5 left-2.5 inline-flex items-center gap-1 rounded-sm bg-surface-container-high px-2 py-0.5 m3-label-small tabular-nums text-on-surface shadow-elevation-1">
                        <Star className="h-3 w-3 fill-primary text-primary" />
                        {item.voteAverage.toFixed(1)}
                      </div>
                    )}

                    <div className="absolute inset-x-3 bottom-3 flex items-center justify-between opacity-100 transition-opacity sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100">
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-primary px-3 py-1 m3-label-small text-on-primary shadow-elevation-2">
                        <Play className="h-3 w-3 fill-current" />
                        Watch
                      </span>
                    </div>
                  </Link>

                  <button
                    type="button"
                    onClick={() => toggleWatchlist(item)}
                    className="m3-state-layer absolute top-2.5 right-2.5 flex h-8 w-8 items-center justify-center rounded-full bg-surface-container-high text-on-surface opacity-100 shadow-elevation-1 transition-all hover:bg-error-container hover:text-on-error-container focus-visible:opacity-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100"
                    aria-label={`Remove ${item.title} from watchlist`}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>

                <div className="mt-2 px-1 space-y-0.5">
                  <Link
                    href={`/${item.mediaType}/${item.id}`}
                    className="block truncate m3-title-small text-on-surface transition-colors group-hover:text-primary"
                  >
                    {item.title}
                  </Link>
                  <p className="m3-body-small tabular-nums text-on-surface-variant">
                    {item.year} · {item.mediaType === "movie" ? "Film" : "Series"}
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
