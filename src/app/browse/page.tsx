import { Suspense } from "react";
import { connection } from "next/server";
import Link from "next/link";
import { discoverMedia, getGenres } from "@/lib/tmdb";
import type { MediaType } from "@/lib/types";
import { MediaCard } from "@/components/media/media-card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";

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

  return (
    <div className="mx-auto max-w-[1440px] px-4 pt-28 pb-16 sm:px-8">
      {/* Header */}
      <div className="mb-8 flex flex-col justify-between gap-6 border-b border-white/8 pb-6 md:flex-row md:items-end">
        <div className="space-y-2">
          <div className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-widest text-accent">
            <span>Catalog</span>
            <span className="text-white/20">/</span>
            <span>{type === "movie" ? "Feature Films" : "Television"}</span>
          </div>
          <h1 className="font-heading text-4xl font-bold tracking-tight sm:text-5xl">
            {type === "movie" ? "Movies" : "Series"}
          </h1>
        </div>

        {/* Type & Sort Controls */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex rounded-full border border-white/10 bg-white/[0.02] p-1">
            <Link
              href={buildUrl({ type: "movie", genre: "", page: 1 })}
              className={`rounded-full px-4 py-1.5 text-xs font-medium transition-colors ${
                type === "movie"
                  ? "bg-accent text-accent-foreground"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              Movies
            </Link>
            <Link
              href={buildUrl({ type: "tv", genre: "", page: 1 })}
              className={`rounded-full px-4 py-1.5 text-xs font-medium transition-colors ${
                type === "tv"
                  ? "bg-accent text-accent-foreground"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              Series
            </Link>
          </div>

          <div className="flex rounded-full border border-white/10 bg-white/[0.02] p-1">
            {SORT_OPTIONS.map((opt) => (
              <Link
                key={opt.value}
                href={buildUrl({ sort: opt.value, page: 1 })}
                className={`rounded-full px-3 py-1.5 font-mono text-[11px] transition-colors ${
                  sortBy === opt.value
                    ? "bg-white/10 text-foreground"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                {opt.label}
              </Link>
            ))}
          </div>
        </div>
      </div>

      {/* Genre Pills */}
      <div className="no-scrollbar mb-8 flex gap-2 overflow-x-auto pb-2">
        <Link
          href={buildUrl({ genre: "", page: 1 })}
          className={`shrink-0 rounded-full border px-3.5 py-1.5 text-xs transition-colors ${
            !genreId
              ? "border-accent/60 bg-accent/15 text-accent"
              : "border-white/10 bg-white/[0.02] text-muted-foreground hover:border-white/25 hover:text-foreground"
          }`}
        >
          All Genres
        </Link>
        {genres.map((g) => (
          <Link
            key={g.id}
            href={buildUrl({ genre: String(g.id), page: 1 })}
            className={`shrink-0 rounded-full border px-3.5 py-1.5 text-xs transition-colors ${
              genreId === String(g.id)
                ? "border-accent/60 bg-accent/15 text-accent"
                : "border-white/10 bg-white/[0.02] text-muted-foreground hover:border-white/25 hover:text-foreground"
            }`}
          >
            {g.name}
          </Link>
        ))}
      </div>

      {/* Results Grid */}
      <div className="grid grid-cols-3 gap-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 xl:grid-cols-7 sm:gap-4">
        {data.results.map((item, idx) => (
          <MediaCard
            key={item.id}
            item={item}
            forcedType={type}
            index={idx}
          />
        ))}
      </div>

      {/* Pagination */}
      <div className="mt-12 flex items-center justify-center gap-3">
        <Button
          variant="outline"
          disabled={page <= 1}
          render={
            page > 1 ? (
              <Link href={buildUrl({ page: page - 1 })} />
            ) : undefined
          }
          className="rounded-full border-white/10"
        >
          Previous
        </Button>
        <span className="font-mono text-xs text-muted-foreground">
          Page {page} of {Math.min(data.total_pages, 500)}
        </span>
        <Button
          variant="outline"
          disabled={page >= Math.min(data.total_pages, 500)}
          render={
            page < Math.min(data.total_pages, 500) ? (
              <Link href={buildUrl({ page: page + 1 })} />
            ) : undefined
          }
          className="rounded-full border-white/10"
        >
          Next
        </Button>
      </div>
    </div>
  );
}

export default function BrowsePage(props: BrowsePageProps) {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-[1440px] px-4 pt-28 pb-16 sm:px-8">
          <Skeleton className="mb-8 h-12 w-48 bg-white/5" />
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4 lg:grid-cols-6">
            {Array.from({ length: 12 }).map((_, i) => (
              <Skeleton key={i} className="aspect-[2/3] rounded-xl bg-white/5" />
            ))}
          </div>
        </div>
      }
    >
      <BrowseContent searchParams={props.searchParams} />
    </Suspense>
  );
}
