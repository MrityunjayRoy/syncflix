"use client";

import * as React from "react";
import Link from "next/link";
import Image from "next/image";
import { Loader2, Play } from "lucide-react";
import type { Episode, SeasonSummary } from "@/lib/types";
import { tmdbBackdrop } from "@/lib/tmdb";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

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
        const res = await fetch(`/api/tmdb/tv/${tvId}/season/${selectedSeason}`);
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
    <section className="mx-auto max-w-[1440px] px-4 py-10 sm:px-8">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4 border-b border-white/8 pb-4">
        <div>
          <span className="font-mono text-[11px] uppercase tracking-widest text-accent">
            Episodes
          </span>
          <h2 className="mt-1 font-heading text-2xl font-bold tracking-tight sm:text-3xl">
            Season {selectedSeason}
          </h2>
        </div>

        <Select
          value={String(selectedSeason)}
          onValueChange={(val) => setSelectedSeason(Number(val))}
        >
          <SelectTrigger className="w-[180px] rounded-full border-white/15 bg-white/[0.04] font-mono text-xs">
            <SelectValue placeholder="Select Season" />
          </SelectTrigger>
          <SelectContent className="border-white/10 bg-[#0d0d12]">
            {validSeasons.map((s) => (
              <SelectItem
                key={s.id}
                value={String(s.season_number)}
                className="font-mono text-xs"
              >
                Season {s.season_number} ({s.episode_count} eps)
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-16 text-xs font-mono uppercase tracking-widest text-muted-foreground">
          <Loader2 className="mr-2 h-4 w-4 animate-spin text-accent" />
          Loading episodes...
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {episodes.map((ep) => {
            const still = tmdbBackdrop(ep.still_path, "w780");
            return (
              <Link
                key={ep.id}
                href={`/watch/tv/${tvId}?s=${ep.season_number}&e=${ep.episode_number}`}
                className="group flex flex-col overflow-hidden rounded-xl border border-white/8 bg-[#0c0c10] transition-all hover:border-accent/40 hover:bg-[#111117]"
              >
                <div className="relative aspect-video w-full overflow-hidden bg-white/[0.03]">
                  {still ? (
                    <Image
                      src={still}
                      alt={ep.name}
                      fill
                      sizes="(max-width: 768px) 100vw, 33vw"
                      className="object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                  ) : (
                    <div className="flex h-full items-center justify-center font-mono text-xs text-muted-foreground">
                      No Preview
                    </div>
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent" />
                  <span className="absolute top-2.5 left-2.5 rounded-full border border-white/15 bg-black/70 px-2.5 py-0.5 font-mono text-[10px] text-accent backdrop-blur-md">
                    E{String(ep.episode_number).padStart(2, "0")}
                  </span>
                  <span className="absolute right-3 bottom-3 flex h-8 w-8 items-center justify-center rounded-full bg-accent text-accent-foreground opacity-0 shadow-lg transition-all group-hover:opacity-100">
                    <Play className="h-3.5 w-3.5 fill-current" />
                  </span>
                </div>

                <div className="flex flex-1 flex-col justify-between space-y-1.5 p-4">
                  <div>
                    <h3 className="line-clamp-1 font-medium text-foreground group-hover:text-accent">
                      {ep.name}
                    </h3>
                    <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-muted-foreground">
                      {ep.overview || "No synopsis available."}
                    </p>
                  </div>
                  {ep.runtime && (
                    <p className="pt-1 font-mono text-[10px] text-muted-foreground">
                      {ep.runtime} MIN
                    </p>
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
