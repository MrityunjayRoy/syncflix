import { Suspense } from "react";
import { notFound } from "next/navigation";
import { getMovieDetail, getTvDetail, tmdbBackdrop } from "@/lib/tmdb";
import type { MediaType } from "@/lib/types";
import { WatchWorkspace } from "@/components/player/watch-workspace";
import { Skeleton } from "@/components/ui/skeleton";

interface WatchPageProps {
  params: Promise<{ type: string; id: string }>;
  searchParams: Promise<{ s?: string; e?: string }>;
}

async function WatchContent({ params, searchParams }: WatchPageProps) {
  const { type, id } = await params;
  const sp = await searchParams;

  if (type !== "movie" && type !== "tv") {
    notFound();
  }

  const mediaType: MediaType = type;
  const tmdbId = Number(id);
  if (Number.isNaN(tmdbId)) notFound();

  if (mediaType === "movie") {
    const movie = await getMovieDetail(tmdbId).catch(() => null);
    if (!movie) notFound();

    return (
      <WatchWorkspace
        tmdbId={movie.id}
        mediaType="movie"
        title={movie.title ?? "Untitled"}
        posterPath={movie.poster_path}
        backdropPath={movie.backdrop_path}
        backdropUrl={tmdbBackdrop(movie.backdrop_path, "w1280")}
      />
    );
  }

  const show = await getTvDetail(tmdbId).catch(() => null);
  if (!show) notFound();

  const season = Math.max(1, Number(sp.s ?? "1") || 1);
  const episode = Math.max(1, Number(sp.e ?? "1") || 1);

  return (
    <WatchWorkspace
      tmdbId={show.id}
      mediaType="tv"
      title={show.name ?? "Untitled"}
      posterPath={show.poster_path}
      backdropPath={show.backdrop_path}
      backdropUrl={tmdbBackdrop(show.backdrop_path, "w1280")}
      season={season}
      episode={episode}
      seasons={show.seasons ?? []}
    />
  );
}

export default function WatchPage(props: WatchPageProps) {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-[1440px] space-y-5 px-4 pt-24 pb-16 sm:px-8">
          <div className="m3-linear-progress" />
          <div className="flex items-center gap-3">
            <Skeleton className="h-9 w-24 rounded-full bg-surface-container-highest" />
            <Skeleton className="h-8 w-56 rounded-full bg-surface-container-highest" />
          </div>
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
            <Skeleton className="aspect-video w-full rounded-3xl bg-surface-container-low" />
            <div className="space-y-4 rounded-3xl bg-surface-container-low p-5">
              <Skeleton className="h-7 w-40 rounded-full bg-surface-container-highest" />
              <div className="space-y-2.5">
                <Skeleton className="h-12 w-full rounded-lg bg-surface-container-highest" />
                <Skeleton className="h-12 w-full rounded-lg bg-surface-container-highest" />
                <Skeleton className="h-12 w-full rounded-lg bg-surface-container-highest" />
              </div>
            </div>
          </div>
        </div>
      }
    >
      <WatchContent params={props.params} searchParams={props.searchParams} />
    </Suspense>
  );
}
