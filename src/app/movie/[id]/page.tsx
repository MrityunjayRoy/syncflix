import { Suspense } from "react";
import Link from "next/link";
import Image from "next/image";
import { notFound } from "next/navigation";
import { Clock, Play, Star } from "lucide-react";
import {
  getMovieDetail,
  getMediaLogo,
  tmdbBackdrop,
  tmdbProfile,
} from "@/lib/tmdb";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { WatchlistButton } from "@/components/media/watchlist-button";
import { MediaRail } from "@/components/media/media-rail";

interface MoviePageProps {
  params: Promise<{ id: string }>;
}

async function MovieDetailContent({ params }: MoviePageProps) {
  const { id } = await params;
  const [movie, logoUrl] = await Promise.all([
    getMovieDetail(id).catch(() => null),
    getMediaLogo("movie", Number(id)),
  ]);
  if (!movie) notFound();

  const backdrop = tmdbBackdrop(movie.backdrop_path, "original");
  const year = movie.release_date?.slice(0, 4) ?? "";
  const cast = movie.credits?.cast?.slice(0, 12) ?? [];
  const related = movie.recommendations?.results?.length
    ? movie.recommendations.results
    : movie.similar?.results ?? [];

  return (
    <div className="pb-16">
      {/* Hero Backdrop */}
      <section className="relative isolate flex min-h-[75vh] items-end pt-32 pb-12">
        <div className="absolute inset-0 z-0 bg-scrim/90">
          {backdrop && (
            <Image
              src={backdrop}
              alt={movie.title ?? "Movie backdrop"}
              fill
              priority
              sizes="100vw"
              className="object-cover"
            />
          )}
          <div className="absolute inset-0 bg-gradient-to-r from-black/82 via-black/45 to-transparent" />
          <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/35 to-black/25" />
          <div className="absolute inset-x-0 bottom-0 h-10 bg-gradient-to-t from-surface to-transparent dark:h-44 dark:via-surface/65" />
        </div>

        <div className="relative z-10 mx-auto flex w-full max-w-[1440px] flex-col gap-6 px-4 sm:px-8 md:flex-row md:items-end">
          <div className="w-full min-w-0 max-w-2xl space-y-4">
            {/* M3 Metadata Chips */}
            <div className="flex flex-wrap items-center gap-2">
              <Badge
                variant="default"
                className="h-7 rounded-sm bg-primary-container px-3 m3-label-medium text-on-primary-container shadow-elevation-1"
              >
                Feature Film
              </Badge>
              {year && (
                <span className="inline-flex h-7 items-center rounded-sm bg-surface-container-high px-2.5 m3-label-medium tabular-nums text-on-surface shadow-elevation-1">
                  {year}
                </span>
              )}
              {movie.runtime ? (
                <span className="inline-flex h-7 items-center gap-1.5 rounded-sm bg-surface-container-high px-2.5 m3-label-medium tabular-nums text-on-surface shadow-elevation-1">
                  <Clock className="h-3.5 w-3.5 text-on-surface-variant" />
                  {movie.runtime} min
                </span>
              ) : null}
              {movie.vote_average > 0 && (
                <span className="inline-flex h-7 items-center gap-1 rounded-sm bg-surface-container-high px-2.5 m3-label-medium tabular-nums text-on-surface shadow-elevation-1">
                  <Star className="h-3.5 w-3.5 fill-primary text-primary" />
                  {movie.vote_average.toFixed(1)}
                </span>
              )}
            </div>

            {logoUrl ? (
              <Image
                src={logoUrl}
                alt={movie.title ?? "Movie title"}
                width={440}
                height={140}
                priority
                className="max-h-32 w-auto max-w-[min(100%,300px)] object-contain object-left drop-shadow-[0_4px_24px_rgba(0,0,0,0.6)] sm:max-h-44 sm:max-w-[min(100%,540px)]"
              />
            ) : (
              <h1 className="m3-display-small sm:m3-display-medium text-white drop-shadow-sm">
                {movie.title}
              </h1>
            )}

            {movie.tagline && (
              <p className="m3-body-medium italic text-white/95">
                &ldquo;{movie.tagline}&rdquo;
              </p>
            )}

            <p className="m3-body-large text-white">
              {movie.overview}
            </p>

            {/* M3 Genre Assist Chips */}
            {movie.genres && movie.genres.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {movie.genres.map((g) => (
                  <Link
                    key={g.id}
                    href={`/browse?type=movie&genre=${g.id}`}
                    className="m3-state-layer inline-flex h-8 items-center rounded-sm border border-outline bg-surface-container-high px-3 m3-label-large text-on-surface shadow-elevation-1 transition-colors hover:bg-secondary-container hover:text-on-secondary-container"
                  >
                    {g.name}
                  </Link>
                ))}
              </div>
            )}

            {/* M3 Expressive Actions */}
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Button
                render={<Link href={`/watch/movie/${movie.id}`} />}
                variant="filled"
                size="xl"
                className="h-12 sm:h-14 rounded-full px-7 shadow-elevation-3"
              >
                <Play className="h-4.5 w-4.5 fill-current" />
                Stream Movie
              </Button>

              <WatchlistButton
                id={movie.id}
                mediaType="movie"
                title={movie.title ?? "Untitled"}
                posterPath={movie.poster_path}
                backdropPath={movie.backdrop_path}
                voteAverage={movie.vote_average}
                year={year}
              />
            </div>
          </div>
        </div>
      </section>

      {/* Cast — M3 Filled Portrait Cards */}
      {cast.length > 0 && (
        <section className="mx-auto max-w-[1440px] px-4 py-6 sm:px-8">
          <div className="mb-4 flex items-center justify-between border-b border-outline-variant pb-3">
            <div className="space-y-1">
              <Badge variant="tonal" className="rounded-sm px-2.5 m3-label-medium">
                Ensemble
              </Badge>
              <h2 className="m3-headline-small sm:m3-headline-medium text-on-surface">
                Cast
              </h2>
            </div>
          </div>

          <div className="no-scrollbar flex gap-3.5 overflow-x-auto pb-2">
            {cast.map((member) => {
              const photo = tmdbProfile(member.profile_path, "w185");
              return (
                <div
                  key={member.id}
                  className="w-[136px] shrink-0 overflow-hidden rounded-lg bg-surface-container-low shadow-elevation-1 ring-1 ring-outline-variant"
                >
                  <div className="relative aspect-[3/4] overflow-hidden bg-surface-container-high">
                    {photo ? (
                      <Image
                        src={photo}
                        alt={member.name}
                        fill
                        sizes="136px"
                        className="object-cover"
                      />
                    ) : (
                      <div className="flex h-full items-center justify-center m3-label-medium text-on-surface-variant">
                        N/A
                      </div>
                    )}
                  </div>
                  <div className="p-2.5">
                    <p className="truncate m3-title-small text-on-surface">
                      {member.name}
                    </p>
                    <p className="mt-0.5 truncate m3-body-small text-on-surface-variant">
                      {member.character}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Recommendations */}
      <MediaRail
        title="More Like This"
        items={related}
        forcedType="movie"
      />
    </div>
  );
}

export default function MoviePage({ params }: MoviePageProps) {
  return (
    <Suspense
      fallback={
        <div className="space-y-6 pb-12">
          <div className="relative h-[72vh] w-full bg-surface-container-low">
            <div className="m3-linear-progress absolute inset-x-0 top-20" />
          </div>
          <div className="mx-auto max-w-[1440px] space-y-4 px-4 sm:px-8">
            <Skeleton className="h-8 w-44 rounded-full bg-surface-container-highest" />
            <div className="flex gap-3.5 overflow-hidden">
              {Array.from({ length: 6 }).map((_, i) => (
                <Skeleton
                  key={i}
                  className="aspect-[3/4] w-[136px] shrink-0 rounded-lg bg-surface-container-highest"
                />
              ))}
            </div>
          </div>
        </div>
      }
    >
      <MovieDetailContent params={params} />
    </Suspense>
  );
}
