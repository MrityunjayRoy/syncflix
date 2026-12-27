import { Suspense } from "react";
import { connection } from "next/server";
import Link from "next/link";
import { Check, ChevronLeft, ChevronRight, Film, Tv } from "lucide-react";
import { discoverMedia, getGenres } from "@/lib/tmdb";
import type { MediaType } from "@/lib/types";
import { MediaCard } from "@/components/media/media-card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

interface BrowsePageProps {
  searchParams: Promise<{
    type?: string;
    genre?: string;
    sort?: string;
    page?: string;
  }>;
}

const SORT_OPTIONS = [
  { value: "popularity.desc", label: "Most Popular" },
  { value: "vote_average.desc", label: "Highest Rated" },
  { value: "primary_release_date.desc", label: "Newest" },
];

async function BrowseContent({ searchParams }: BrowsePageProps) {
  await connection();
  const params = await searchParams;
  const type: MediaType = params.type === "tv" ? "tv" : "movie";
  const genreId = params.genre || "";
  const sortBy = params.sort || "popularity.desc";
  const page = Math.max(1, Number(params.page ?? "1") || 1);

  const [genres, data] = await Promise.all([
    getGenres(type),
    discoverMedia(type, {
      page,
      genreId: genreId || undefined,
      sortBy:
        type === "tv" && sortBy === "primary_release_date.desc"
          ? "first_air_date.desc"
          : sortBy,
    }),
  ]);

  const buildUrl = (overrides: Record<string, string | number | undefined>) => {
    const sp = new URLSearchParams();
    const nextType = (overrides.type as string) ?? type;
    const nextGenre =
      overrides.genre !== undefined ? String(overrides.genre) : genreId;
    const nextSort =
      overrides.sort !== undefined ? String(overrides.sort) : sortBy;
    const nextPage =
      overrides.page !== undefined ? Number(overrides.page) : 1;

    sp.set("type", nextType);
    if (nextGenre) sp.set("genre", nextGenre);
    if (nextSort && nextSort !== "popularity.desc") sp.set("sort", nextSort);
    if (nextPage > 1) sp.set("page", String(nextPage));
    return `/browse?${sp.toString()}`;
  };

  const maxPages = Math.min(data.total_pages, 500);

  return (
    <div className="mx-auto max-w-[1440px] px-4 pt-24 pb-16 sm:px-8 sm:pt-28">
      {/* Material 3 Header */}
      <div className="mb-6 flex flex-col justify-between gap-5 border-b border-outline-variant pb-6 lg:flex-row lg:items-end">
        <div className="space-y-2">
          <div className="flex items-center gap-2">
            <Badge variant="tonal" className="rounded-sm px-2.5 m3-label-medium">
              Catalog
            </Badge>
            <span className="m3-label-medium text-on-surface-variant">
              {type === "movie" ? "Feature Films" : "Television"}
            </span>
          </div>
          <h1 className="m3-headline-large sm:m3-display-small text-on-surface">
            {type === "movie" ? "Movies" : "Series"}
          </h1>
        </div>

        {/* M3 Segmented Controls */}
        <div className="flex w-full flex-wrap items-center gap-3 sm:w-auto">
          {/* M3 Segmented Button: Media Type */}
          <div
            role="group"
            aria-label="Media type"
            className="inline-flex shrink-0 overflow-hidden rounded-full border border-outline bg-surface-container-low"
          >
            <Link
              href={buildUrl({ type: "movie", genre: "", page: 1 })}
              aria-current={type === "movie" ? "page" : undefined}
              className={cn(
                "m3-state-layer inline-flex h-10 items-center gap-2 px-4 m3-label-large transition-colors",
                type === "movie"
                  ? "bg-secondary-container text-on-secondary-container"
                  : "text-on-surface-variant hover:text-on-surface"
              )}
            >
              {type === "movie" ? (
                <Check className="h-4 w-4" />
              ) : (
                <Film className="h-4 w-4" />
              )}
              Movies
            </Link>
            <Link
              href={buildUrl({ type: "tv", genre: "", page: 1 })}
              aria-current={type === "tv" ? "page" : undefined}
              className={cn(
                "m3-state-layer inline-flex h-10 items-center gap-2 border-l border-outline px-4 m3-label-large transition-colors",
                type === "tv"
                  ? "bg-secondary-container text-on-secondary-container"
                  : "text-on-surface-variant hover:text-on-surface"
              )}
            >
              {type === "tv" ? (
                <Check className="h-4 w-4" />
              ) : (
                <Tv className="h-4 w-4" />
              )}
              Series
            </Link>
          </div>

          {/* M3 Segmented Control: Sort */}
          <div
            role="group"
            aria-label="Sort order"
            className="no-scrollbar inline-flex max-w-full w-full sm:w-auto overflow-x-auto rounded-full border border-outline bg-surface-container-low p-1"
          >
            {SORT_OPTIONS.map((opt) => {
              const active = sortBy === opt.value;
              return (
                <Link
                  key={opt.value}
                  href={buildUrl({ sort: opt.value, page: 1 })}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "m3-state-layer inline-flex h-8 shrink-0 items-center rounded-full px-3.5 m3-label-medium sm:m3-label-large transition-colors whitespace-nowrap",
                    active
                      ? "bg-primary-container text-on-primary-container"
                      : "text-on-surface-variant hover:text-on-surface"
                  )}
                >
                  {opt.label}
                </Link>
              );
            })}
          </div>
        </div>
      </div>

      {/* Material 3 Filter Chips (Genres) */}
      <div className="no-scrollbar mb-7 flex gap-2 overflow-x-auto pb-1.5">
        <Link
          href={buildUrl({ genre: "", page: 1 })}
          aria-current={!genreId ? "page" : undefined}
          className={cn(
            "m3-state-layer inline-flex h-8 shrink-0 items-center gap-1.5 rounded-sm border px-3.5 m3-label-medium sm:m3-label-large transition-colors",
            !genreId
              ? "border-transparent bg-secondary-container text-on-secondary-container"
              : "border-outline bg-surface-container-low text-on-surface-variant hover:text-on-surface"
          )}
        >
          {!genreId && <Check className="h-3.5 w-3.5" />}
          All Genres
        </Link>
        {genres.map((g) => {
          const active = genreId === String(g.id);
          return (
            <Link
              key={g.id}
              href={buildUrl({ genre: String(g.id), page: 1 })}
              aria-current={active ? "page" : undefined}
              className={cn(
                "m3-state-layer inline-flex h-8 shrink-0 items-center gap-1.5 rounded-sm border px-3.5 m3-label-medium sm:m3-label-large transition-colors",
                active
                  ? "border-transparent bg-secondary-container text-on-secondary-container"
                  : "border-outline bg-surface-container-low text-on-surface-variant hover:text-on-surface"
              )}
            >
              {active && <Check className="h-3.5 w-3.5" />}
              {g.name}
            </Link>
          );
        })}
      </div>

      {/* Results Grid */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 sm:gap-4">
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
            page > 1 ? <Link href={buildUrl({ page: page - 1 })} /> : undefined
          }
          className="h-10 gap-1.5 rounded-full px-4"
        >
          <ChevronLeft className="h-4 w-4" />
          Previous
        </Button>

        <span className="inline-flex h-10 items-center rounded-full bg-surface-container-high px-4 m3-label-medium tabular-nums text-on-surface">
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
    </div>
  );
}

export default function BrowsePage(props: BrowsePageProps) {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-[1440px] space-y-6 px-4 pt-24 pb-16 sm:px-8 sm:pt-28">
          <div className="m3-linear-progress" />
          <Skeleton className="h-12 w-52 rounded-full bg-surface-container-highest" />
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 sm:gap-4">
            {Array.from({ length: 12 }).map((_, i) => (
              <Skeleton
                key={i}
                className="aspect-[2/3] rounded-lg bg-surface-container-highest"
              />
            ))}
          </div>
        </div>
      }
    >
      <BrowseContent searchParams={props.searchParams} />
    </Suspense>
  );
}
