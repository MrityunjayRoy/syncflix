import { Suspense } from "react";
import Link from "next/link";
import Image from "next/image";
import { notFound } from "next/navigation";
import { Clock, Play, Star } from "lucide-react";
import {
  getMovieDetail,
  tmdbBackdrop,
  tmdbPoster,
  tmdbProfile,
} from "@/lib/tmdb";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { WatchlistButton } from "@/components/media/watchlist-button";
import { MediaRail } from "@/components/media/media-rail";

interface MoviePageProps {
  params: Promise<{ id: string }>;
}

async function MovieDetailContent({ params }: MoviePageProps) {
  const { id } = await params;
  const movie = await getMovieDetail(id).catch(() => null);
  if (!movie) notFound();

  const backdrop = tmdbBackdrop(movie.backdrop_path, "original");
  const poster = tmdbPoster(movie.poster_path, "w500");
  const year = movie.release_date?.slice(0, 4) ?? "";
  const cast = movie.credits?.cast?.slice(0, 12) ?? [];
  const related = movie.recommendations?.results?.length
    ? movie.recommendations.results
    : movie.similar?.results ?? [];

  return (
    <div className="pb-16">
      {/* Hero Backdrop */}
      <section className="relative flex min-h-[75vh] items-end border-b border-white/8 pt-32 pb-14">
        {backdrop && (
          <div className="absolute inset-0 -z-10">
            <Image
              src={backdrop}
              alt={movie.title ?? "Movie backdrop"}
              fill
              priority
              sizes="100vw"
              className="object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#060608] via-[#060608]/70 to-[#060608]/35" />
            <div className="absolute inset-0 bg-gradient-to-r from-[#060608] via-[#060608]/60 to-transparent" />
          </div>
        )}

        <div className="mx-auto flex w-full max-w-[1440px] flex-col gap-8 px-4 sm:px-8 md:flex-row md:items-end">
          {poster && (
            <div className="relative hidden aspect-[2/3] w-56 shrink-0 overflow-hidden rounded-2xl border border-white/15 shadow-2xl md:block lg:w-64">
              <Image
                src={poster}
                alt={movie.title ?? "Poster"}
                fill
                sizes="256px"
                className="object-cover"
              />
            </div>
          )}

          <div className="max-w-2xl space-y-5">
            <div className="flex flex-wrap items-center gap-2.5">
              <Badge className="border-accent/40 bg-accent/15 font-mono text-[10px] uppercase tracking-widest text-accent">
                Feature Film
              </Badge>
              {year && (
                <span className="font-mono text-xs text-muted-foreground">
                  {year}
                </span>
              )}
              {movie.runtime && (
                <span className="inline-flex items-center gap-1 font-mono text-xs text-muted-foreground">
                  <Clock className="h-3 w-3" />
                  {movie.runtime} min
                </span>
              )}
              {movie.vote_average > 0 && (
                <span className="inline-flex items-center gap-1 font-mono text-xs text-accent">
                  <Star className="h-3 w-3 fill-accent text-accent" />
                  {movie.vote_average.toFixed(1)}
                </span>
              )}
            </div>

            <h1 className="font-heading text-4xl font-extrabold leading-[1.04] tracking-tight sm:text-6xl">
              {movie.title}
            </h1>

            {movie.tagline && (
              <p className="font-mono text-xs italic tracking-wide text-accent/90">
                &ldquo;{movie.tagline}&rdquo;
              </p>
            )}

            <p className="text-sm leading-relaxed text-white/80 sm:text-base">
              {movie.overview}
            </p>

            <div className="flex flex-wrap gap-2">
              {movie.genres?.map((g) => (
                <Link
                  key={g.id}
                  href={`/browse?type=movie&genre=${g.id}`}
                  className="rounded-full border border-white/10 bg-white/[0.04] px-3 py-1 font-mono text-[11px] text-muted-foreground transition-colors hover:border-accent/40 hover:text-foreground"
                >
                  {g.name}
                </Link>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <Button
                render={<Link href={`/watch/movie/${movie.id}`} />}
                size="lg"
                className="h-12 gap-2.5 rounded-full bg-accent px-8 text-sm font-semibold text-accent-foreground shadow-[0_0_40px_rgba(229,192,123,0.3)] hover:bg-accent/90"
              >
                <Play className="h-4 w-4 fill-current" />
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

      {/* Cast */}
      {cast.length > 0 && (
        <section className="mx-auto max-w-[1440px] px-4 py-10 sm:px-8">
          <div className="mb-5 border-b border-white/8 pb-3">
            <span className="font-mono text-[11px] uppercase tracking-widest text-accent">
              Ensemble
            </span>
            <h2 className="mt-1 font-heading text-2xl font-bold tracking-tight">
              Cast
            </h2>
          </div>

          <div className="no-scrollbar flex gap-4 overflow-x-auto pb-2">
            {cast.map((member) => {
              const photo = tmdbProfile(member.profile_path, "w185");
              return (
                <div
                  key={member.id}
                  className="w-[130px] shrink-0 space-y-2"
                >
                  <div className="relative aspect-[3/4] overflow-hidden rounded-xl border border-white/8 bg-white/[0.03]">
                    {photo ? (
                      <Image
                        src={photo}
                        alt={member.name}
                        fill
                        sizes="130px"
                        className="object-cover"
                      />
                    ) : (
                      <div className="flex h-full items-center justify-center font-mono text-xs text-muted-foreground">
                        N/A
                      </div>
                    )}
                  </div>
                  <div>
                    <p className="truncate text-xs font-medium text-foreground">
                      {member.name}
                    </p>
                    <p className="truncate font-mono text-[10px] text-muted-foreground">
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
        indexLabel="06"
        title="More Like This"
        subtitle="Curated Picks"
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
        <div className="mx-auto max-w-[1440px] px-4 pt-32 font-mono text-xs text-muted-foreground sm:px-8">
          Loading film details...
        </div>
      }
    >
      <MovieDetailContent params={params} />
    </Suspense>
  );
}
