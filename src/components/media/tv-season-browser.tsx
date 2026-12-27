"use client";

import * as React from "react";
import Link from "next/link";
import Image from "next/image";
import { Clock, Play } from "lucide-react";
import type { Episode, SeasonSummary } from "@/lib/types";
import { tmdbBackdrop } from "@/lib/tmdb";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";

interface TvSeasonBrowserProps {
  tvId: number;
  seasons: SeasonSummary[];
}

export function TvSeasonBrowser({ tvId, seasons }: TvSeasonBrowserProps) {
  const validSeasons = React.useMemo(
    () => seasons.filter((s) => s.season_number > 0),
    [seasons]
  );
  const [selectedSeason, setSelectedSeason] = React.useState<number>(
    validSeasons[0]?.season_number ?? 1
  );
  const [episodes, setEpisodes] = React.useState<Episode[]>([]);
  const [loading, setLoading] = React.useState(true);

  React.useEffect(() => {
    let active = true;
    const load = async () => {
      setLoading(true);
      try {
        const res = await fetch(
          `/api/tmdb/tv/${tvId}/season/${selectedSeason}`
        );
        const data = await res.json();
        if (active) {
          setEpisodes(data.episodes ?? []);
        }
      } catch {
        if (active) setEpisodes([]);
      } finally {
        if (active) setLoading(false);
      }
    };
    load();

    return () => {
      active = false;
    };
  }, [tvId, selectedSeason]);

  if (validSeasons.length === 0) return null;

  return (
    <section className="mx-auto max-w-[1440px] px-4 py-6 sm:px-8">
      <div className="mb-5 flex flex-wrap items-end justify-between gap-4 border-b border-outline-variant pb-4">
        <div className="space-y-1.5">
          <Badge
            variant="outline"
            className="rounded-sm border-outline bg-surface-container-high px-2.5 m3-label-medium text-on-surface"
          >
            Episodes
          </Badge>
          <h2 className="m3-headline-small sm:m3-headline-medium text-on-surface">
            Season {selectedSeason}
          </h2>
        </div>

        <Select
          value={String(selectedSeason)}
          onValueChange={(val) => setSelectedSeason(Number(val))}
        >
          <SelectTrigger className="w-[205px] border-outline m3-label-large">
            <SelectValue placeholder="Select Season" />
          </SelectTrigger>
          <SelectContent>
            {validSeasons.map((s) => (
              <SelectItem key={s.id} value={String(s.season_number)}>
                Season {s.season_number} ({s.episode_count} eps)
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {loading ? (
        <div className="space-y-4">
          <div className="m3-linear-progress" />
          <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }).map((_, i) => (
              <Skeleton key={i} className="h-64 rounded-lg" />
            ))}
          </div>
        </div>
      ) : (
        <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
          {episodes.map((ep) => {
            const still = tmdbBackdrop(ep.still_path, "w780");
            return (
              <Link
                key={ep.id}
                href={`/watch/tv/${tvId}?s=${ep.season_number}&e=${ep.episode_number}`}
                className="m3-state-layer group flex flex-col overflow-hidden rounded-lg bg-surface-container-low shadow-elevation-1 ring-1 ring-outline-variant transition-[background-color,box-shadow,ring-color] duration-250 hover:bg-surface-container hover:shadow-elevation-3 hover:ring-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
              >
                <div className="relative aspect-video w-full overflow-hidden bg-surface-container-high">
                  {still ? (
                    <Image
                      src={still}
                      alt={ep.name}
                      fill
                      sizes="(max-width: 768px) 100vw, 33vw"
                      className="object-cover"
                    />
                  ) : (
                    <div className="flex h-full items-center justify-center m3-body-small text-on-surface-variant">
                      No Preview
                    </div>
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-scrim/80 via-transparent to-transparent" />
                  <span className="absolute top-3 left-3 rounded-sm bg-primary-container px-2.5 py-0.5 font-mono m3-label-small tabular-nums text-on-primary-container shadow-elevation-1">
                    E{String(ep.episode_number).padStart(2, "0")}
                  </span>
                  <span className="absolute right-3 bottom-3 flex h-10 w-10 items-center justify-center rounded-lg bg-primary text-on-primary opacity-100 shadow-elevation-2 transition-all duration-200 sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100">
                    <Play className="h-4 w-4 fill-current" />
                  </span>
                </div>

                <div className="flex flex-1 flex-col justify-between space-y-2 p-4">
                  <div>
                    <h3 className="line-clamp-1 m3-title-medium text-on-surface transition-colors group-hover:text-primary">
                      {ep.name}
                    </h3>
                    <p className="mt-1 line-clamp-2 m3-body-small text-on-surface-variant">
                      {ep.overview || "No synopsis available."}
                    </p>
                  </div>
                  {ep.runtime && (
                    <div className="pt-1">
                      <span className="inline-flex items-center gap-1 rounded-sm bg-surface-container-high px-2 py-0.5 m3-label-small tabular-nums text-on-surface-variant">
                        <Clock className="h-3 w-3" />
                        {ep.runtime} min
                      </span>
                    </div>
                  )}
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </section>
  );
}
