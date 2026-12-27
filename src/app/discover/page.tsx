import { Suspense } from "react";
import { connection } from "next/server";
import Link from "next/link";
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Compass,
  Film,
  Tv,
} from "lucide-react";
import { discoverMedia, getGenres } from "@/lib/tmdb";
import type { MediaType } from "@/lib/types";
import { MediaCard } from "@/components/media/media-card";
import { DiscoverFilters } from "@/components/media/discover-filters";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

interface DiscoverPageProps {
  searchParams: Promise<{
    type?: string;
    genre?: string;
    sort?: string;
    era?: string;
    rating?: string;
    language?: string;
    runtime?: string;
    page?: string;
  }>;
}

function resolveEraParams(era: string): {
  year?: string;
  dateGte?: string;
  dateLte?: string;
} {
  if (!era || era === "all") return {};
  if (/^\d{4}$/.test(era)) return { year: era };
  if (era === "2010s") return { dateGte: "2010-01-01", dateLte: "2019-12-31" };
  if (era === "2000s") return { dateGte: "2000-01-01", dateLte: "2009-12-31" };
  if (era === "1990s") return { dateGte: "1990-01-01", dateLte: "1999-12-31" };
  if (era === "classic") return { dateLte: "1989-12-31" };
  return {};
}

function resolveRuntimeParams(runtime: string): {
  runtimeGte?: number;
  runtimeLte?: number;
} {
  if (runtime === "short") return { runtimeLte: 89 };
  if (runtime === "standard") return { runtimeGte: 90, runtimeLte: 120 };
  if (runtime === "feature") return { runtimeGte: 120, runtimeLte: 150 };
  if (runtime === "epic") return { runtimeGte: 150 };
  return {};
}

function resolveSortBy(sort: string, type: MediaType): string {
  if (type === "tv") {
    if (sort === "release_date.desc") return "first_air_date.desc";
    if (sort === "title.asc") return "name.asc";
  } else {
    if (sort === "release_date.desc") return "primary_release_date.desc";
  }
  return sort || "popularity.desc";
}

async function DiscoverContent({ searchParams }: DiscoverPageProps) {
  await connection();
  const params = await searchParams;
  const type: MediaType = params.type === "tv" ? "tv" : "movie";
  const genre = params.genre || "all";
  const sort = params.sort || "popularity.desc";
  const era = params.era || "all";
  const rating = params.rating || "all";
  const language = params.language || "all";
  const runtime = params.runtime || "all";
  const page = Math.max(1, Number(params.page ?? "1") || 1);

  const eraParams = resolveEraParams(era);
  const runtimeParams = resolveRuntimeParams(runtime);
  const minRating =
    rating !== "all" && Number.isFinite(Number(rating))
      ? Number(rating)
      : undefined;

  const [genres, data] = await Promise.all([
    getGenres(type),
    discoverMedia(type, {
      page,
      genreId: genre !== "all" ? genre : undefined,
      sortBy: resolveSortBy(sort, type),
      ...eraParams,
      ...runtimeParams,
      minRating,
      language: language !== "all" ? language : undefined,
    }),
  ]);

  const buildUrl = (overrides: Record<string, string | number | undefined>) => {
    const sp = new URLSearchParams();
    const nextType = (overrides.type as string) ?? type;
    const nextGenre =
      overrides.genre !== undefined ? String(overrides.genre) : genre;
    const nextSort =
      overrides.sort !== undefined ? String(overrides.sort) : sort;
    const nextEra = overrides.era !== undefined ? String(overrides.era) : era;
    const nextRating =
      overrides.rating !== undefined ? String(overrides.rating) : rating;
    const nextLanguage =
      overrides.language !== undefined ? String(overrides.language) : language;
    const nextRuntime =
      overrides.runtime !== undefined ? String(overrides.runtime) : runtime;
    const nextPage =
      overrides.page !== undefined ? Number(overrides.page) : 1;

    if (nextType !== "movie") sp.set("type", nextType);
    if (nextGenre && nextGenre !== "all") sp.set("genre", nextGenre);
    if (nextSort && nextSort !== "popularity.desc") sp.set("sort", nextSort);
    if (nextEra && nextEra !== "all") sp.set("era", nextEra);
    if (nextRating && nextRating !== "all") sp.set("rating", nextRating);
    if (nextLanguage && nextLanguage !== "all")
      sp.set("language", nextLanguage);
    if (nextRuntime && nextRuntime !== "all") sp.set("runtime", nextRuntime);
    if (nextPage > 1) sp.set("page", String(nextPage));
    const qs = sp.toString();
    return qs ? `/discover?${qs}` : "/discover";
  };

  const maxPages = Math.max(1, Math.min(data.total_pages, 500));

  return (
    <div className="mx-auto max-w-[1440px] px-4 pt-24 pb-16 sm:px-8 sm:pt-28">
      {/* Material 3 Header */}
      <div className="mb-6 flex flex-col justify-between gap-5 border-b border-outline-variant pb-6 lg:flex-row lg:items-end">
        <div className="space-y-2">
          <div className="flex items-center gap-2">
            <Badge variant="default" className="gap-1.5 rounded-sm px-2.5">
              <Compass className="h-3.5 w-3.5" />
              Discover
            </Badge>
            <span className="m3-label-medium text-on-surface-variant">
              {data.total_results.toLocaleString()} titles
            </span>
          </div>
          <h1 className="m3-display-small sm:m3-display-medium text-on-surface">
            Discover {type === "movie" ? "Movies" : "Series"}
          </h1>
        </div>

        {/* M3 Segmented Button: Media Type */}
        <div
          role="group"
          aria-label="Media type"
          className="inline-flex w-fit overflow-hidden rounded-full border border-outline bg-surface-container-low"
        >
          <Link
            href={buildUrl({ type: "movie", genre: "all", page: 1 })}
            className={cn(
              "m3-state-layer m3-label-large inline-flex h-10 items-center gap-2 px-4 transition-colors",
              type === "movie"
                ? "bg-secondary-container text-on-secondary-container"
                : "text-on-surface-variant hover:text-on-surface"
            )}
          >
            {type === "movie" ? (
              <Check className="h-3.5 w-3.5" />
            ) : (
              <Film className="h-3.5 w-3.5" />
            )}
            Movies
          </Link>
          <Link
            href={buildUrl({ type: "tv", genre: "all", page: 1 })}
            className={cn(
              "m3-state-layer m3-label-large inline-flex h-10 items-center gap-2 border-l border-outline px-4 transition-colors",
              type === "tv"
                ? "bg-secondary-container text-on-secondary-container"
                : "text-on-surface-variant hover:text-on-surface"
            )}
          >
            {type === "tv" ? (
              <Check className="h-3.5 w-3.5" />
            ) : (
              <Tv className="h-3.5 w-3.5" />
            )}
            Series
          </Link>
        </div>
      </div>

      {/* Filter Dropdowns */}
      <DiscoverFilters
        type={type}
        genres={genres}
        genre={genre}
        sort={sort}
        era={era}
        rating={rating}
        language={language}
        runtime={runtime}
      />

      {/* Results Grid or Empty State */}
      {data.results.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-3xl border border-outline-variant bg-surface-container-low px-6 py-20 text-center">
          <span className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-primary-container text-on-primary-container">
            <Compass className="h-6 w-6" />
          </span>
          <p className="m3-title-large text-on-surface">No matching titles</p>
          <p className="mt-1.5 max-w-sm m3-body-medium text-on-surface-variant">
            Try widening your rating, runtime, or release era filters.
          </p>
          <Button
            render={
              <Link href={type === "tv" ? "/discover?type=tv" : "/discover"} />
            }
            variant="filled"
            size="lg"
            className="mt-6 rounded-full px-7"
          >
            Reset Filters
          </Button>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 xl:grid-cols-7 sm:gap-4">
            {data.results.map((item, idx) => (
              <MediaCard
                key={item.id}
                item={item}
                forcedType={type}
                index={idx}
              />
            ))}
          </div>

          {/* Material 3 Pagination Bar */}
          <div className="mt-10 flex items-center justify-center gap-3">
            <Button
              variant="tonal"
              disabled={page <= 1}
              render={
                page > 1 ? (
                  <Link href={buildUrl({ page: page - 1 })} />
                ) : undefined
              }
              className="h-10 gap-1.5 rounded-full px-4"
            >
              <ChevronLeft className="h-4 w-4" />
              Previous
            </Button>

            <span className="inline-flex h-10 items-center rounded-full bg-surface-container-high px-4 m3-label-large tabular-nums text-on-surface-variant">
              Page {page} of {maxPages}
            </span>

            <Button
              variant="tonal"
              disabled={page >= maxPages}
              render={
                page < maxPages ? (
                  <Link href={buildUrl({ page: page + 1 })} />
                ) : undefined
              }
              className="h-10 gap-1.5 rounded-full px-4"
            >
              Next
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </>
      )}
    </div>
  );
}

export default function DiscoverPage(props: DiscoverPageProps) {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-[1440px] space-y-6 px-4 pt-24 pb-16 sm:px-8 sm:pt-28">
          <div className="m3-linear-progress" />
          <Skeleton className="h-12 w-56 rounded-full" />
          <Skeleton className="h-32 w-full rounded-2xl" />
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 xl:grid-cols-7 sm:gap-4">
            {Array.from({ length: 14 }).map((_, i) => (
              <Skeleton key={i} className="aspect-[2/3] rounded-lg" />
            ))}
          </div>
        </div>
      }
    >
      <DiscoverContent searchParams={props.searchParams} />
    </Suspense>
  );
}
