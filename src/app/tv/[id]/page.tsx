import { Suspense } from "react";
import Link from "next/link";
import Image from "next/image";
import { notFound } from "next/navigation";
import { Play, Star, Tv } from "lucide-react";
import {
  getTvDetail,
  getMediaLogo,
  tmdbBackdrop,
  tmdbPoster,
  tmdbProfile,
} from "@/lib/tmdb";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { WatchlistButton } from "@/components/media/watchlist-button";
import { TvSeasonBrowser } from "@/components/media/tv-season-browser";
import { MediaRail } from "@/components/media/media-rail";

interface TvPageProps {
  params: Promise<{ id: string }>;
}

async function TvDetailContent({ params }: TvPageProps) {
  const { id } = await params;
  const [show, logoUrl] = await Promise.all([
    getTvDetail(id).catch(() => null),
    getMediaLogo("tv", Number(id)),
  ]);
  if (!show) notFound();

  const backdrop = tmdbBackdrop(show.backdrop_path, "original");
  const poster = tmdbPoster(show.poster_path, "w500");
  const year = show.first_air_date?.slice(0, 4) ?? "";
  const cast = show.credits?.cast?.slice(0, 12) ?? [];
  const related = show.recommendations?.results?.length
    ? show.recommendations.results
    : show.similar?.results ?? [];

  return (
    <div className="pb-16">
      {/* Hero Backdrop */}
      <section className="relative isolate flex min-h-[75vh] items-end pt-32 pb-14">
        {backdrop && (
          <div className="absolute inset-0 z-0">
            <Image
              src={backdrop}
              alt={show.name ?? "Series backdrop"}
              fill
              priority
              sizes="100vw"
              className="object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#060608] via-transparent to-transparent" />
          </div>
        )}

        <div className="relative z-10 mx-auto flex w-full max-w-[1440px] flex-col gap-5 px-4 sm:px-8 md:flex-row md:items-end">
          {poster && (
            <div className="relative hidden aspect-[2/3] w-56 shrink-0 overflow-hidden rounded-2xl border border-white/15 shadow-2xl md:block lg:w-64">
              <Image
                src={poster}
                alt={show.name ?? "Poster"}
                fill
                sizes="256px"
                className="object-cover"
              />
            </div>
          )}

          <div className="max-w-2xl space-y-3.5">
            <div className="flex flex-wrap items-center gap-2.5">
              <Badge className="border-accent/40 bg-accent/15 font-mono text-[10px] uppercase tracking-widest text-accent">
                Television Series
              </Badge>
              {year && (
                <span className="font-mono text-xs text-muted-foreground">
                  {year}
                </span>
              )}
              <span className="inline-flex items-center gap-1 font-mono text-xs text-muted-foreground">
                <Tv className="h-3 w-3" />
                {show.number_of_seasons} Seasons · {show.number_of_episodes} Eps
              </span>
              {show.vote_average > 0 && (
                <span className="inline-flex items-center gap-1 font-mono text-xs text-accent">
                  <Star className="h-3 w-3 fill-accent text-accent" />
                  {show.vote_average.toFixed(1)}
                </span>
              )}
            </div>

            {logoUrl ? (
              <Image
                src={logoUrl}
                alt={show.name ?? "Series title"}
                width={440}
                height={140}
                priority
                className="max-h-24 max-w-[300px] w-auto object-contain object-left sm:max-h-32 sm:max-w-[440px]"
              />
            ) : (
              <h1 className="font-heading text-4xl font-extrabold leading-[1.04] tracking-tight sm:text-6xl">
                {show.name}
              </h1>
            )}

            {show.tagline && (
              <p className="font-mono text-xs italic tracking-wide text-accent/90">
                &ldquo;{show.tagline}&rdquo;
              </p>
            )}

            <p className="text-sm leading-relaxed text-white/80 sm:text-base">
              {show.overview}
            </p>

            <div className="flex flex-wrap gap-2">
              {show.genres?.map((g) => (
                <Link
                  key={g.id}
                  href={`/browse?type=tv&genre=${g.id}`}
                  className="rounded-full border border-white/10 bg-white/[0.04] px-3 py-1 font-mono text-[11px] text-muted-foreground transition-colors hover:border-accent/40 hover:text-foreground"
                >
                  {g.name}
                </Link>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <Button
                render={<Link href={`/watch/tv/${show.id}?s=1&e=1`} />}
                size="lg"
                className="h-12 gap-2.5 rounded-full bg-accent px-8 text-sm font-semibold text-accent-foreground shadow-[0_0_40px_rgba(229,192,123,0.3)] hover:bg-accent/90"
              >
                <Play className="h-4 w-4 fill-current" />
                Watch S01E01
              </Button>

              <WatchlistButton
                id={show.id}
                mediaType="tv"
                title={show.name ?? "Untitled"}
                posterPath={show.poster_path}
                backdropPath={show.backdrop_path}
                voteAverage={show.vote_average}
                year={year}
              />
            </div>
          </div>
        </div>
      </section>

      {/* Season & Episode Browser */}
      <TvSeasonBrowser tvId={show.id} seasons={show.seasons ?? []} />

      {/* Cast */}
      {cast.length > 0 && (
        <section className="mx-auto max-w-[1440px] px-4 py-5 sm:px-8">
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
                <div key={member.id} className="w-[130px] shrink-0 space-y-2">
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
        forcedType="tv"
      />
    </div>
  );
}

export default function TvPage({ params }: TvPageProps) {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-[1440px] px-4 pt-32 font-mono text-xs text-muted-foreground sm:px-8">
          Loading series details...
        </div>
      }
    >
      <TvDetailContent params={params} />
    </Suspense>
  );
}
