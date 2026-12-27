import { Suspense } from "react";
import { searchMulti } from "@/lib/tmdb";
import { MediaCard } from "@/components/media/media-card";
import { Skeleton } from "@/components/ui/skeleton";
import { Search } from "lucide-react";

interface SearchPageProps {
  searchParams: Promise<{ q?: string; page?: string }>;
}

async function SearchResults({ searchParams }: SearchPageProps) {
  const params = await searchParams;
  const query = params.q?.trim() ?? "";
  const page = Math.max(1, Number(params.page ?? "1") || 1);

  const data = query ? await searchMulti(query, page) : null;

  return (
    <div className="mx-auto max-w-[1440px] px-4 pt-24 pb-16 sm:px-8 sm:pt-28">
      <div className="mb-7 space-y-4">
        <h1 className="m3-headline-medium sm:m3-headline-large text-on-surface">
          {query ? (
            <>
              Results for{" "}
              <span className="text-primary">&ldquo;{query}&rdquo;</span>
            </>
          ) : (
            "Search"
          )}
        </h1>

        {/* Authentic Material 3 Search Bar */}
        <form action="/search" method="GET" className="relative max-w-xl">
          <div className="flex h-14 items-center gap-3 rounded-full border border-outline bg-surface-container-high pl-5 pr-2 shadow-elevation-1 transition-all focus-within:border-primary focus-within:bg-surface-container-highest focus-within:ring-2 focus-within:ring-primary/25">
            <Search className="h-5 w-5 shrink-0 text-on-surface-variant" />
            <input
              type="search"
              name="q"
              defaultValue={query}
              placeholder="Search movies and series..."
              aria-label="Search movies and series"
              className="h-full w-full min-w-0 bg-transparent m3-body-large text-on-surface placeholder:text-on-surface-variant focus:outline-none"
            />
            <button
              type="submit"
              className="m3-state-layer h-10 shrink-0 rounded-full bg-primary px-5 m3-label-large text-on-primary shadow-elevation-1 transition-all"
            >
              Search
            </button>
          </div>
        </form>
      </div>

      {!query && (
        <div className="flex flex-col items-center justify-center rounded-3xl border border-outline-variant bg-surface-container-low px-6 py-16 text-center">
          <span className="mb-3 flex h-12 w-12 items-center justify-center rounded-lg bg-secondary-container text-on-secondary-container">
            <Search className="h-5 w-5" />
          </span>
          <p className="m3-title-large text-on-surface">
            Search the full TMDB catalog
          </p>
          <p className="mt-1.5 m3-body-medium text-on-surface-variant">
            Press{" "}
            <kbd className="rounded-xs bg-surface-container-high px-1.5 py-0.5 font-mono m3-label-small text-on-surface">
              ⌘K
            </kbd>{" "}
            anywhere for instant search &amp; genre shortcuts.
          </p>
        </div>
      )}

      {query && data && data.results.length === 0 && (
        <div className="rounded-3xl border border-outline-variant bg-surface-container-low px-6 py-16 text-center">
          <p className="m3-title-large text-on-surface">
            No movies or series matched &ldquo;{query}&rdquo;.
          </p>
          <p className="mt-1.5 m3-body-medium text-on-surface-variant">
            Check the spelling or try searching with a broader title.
          </p>
        </div>
      )}

      {data && data.results.length > 0 && (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 sm:gap-4">
          {data.results.map((item, idx) => (
            <MediaCard
              key={`${item.media_type}-${item.id}`}
              item={item}
              index={idx}
            />
          ))}
        </div>
      )}
    </div>
  );
}

export default function SearchPage(props: SearchPageProps) {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-[1440px] space-y-6 px-4 pt-24 pb-16 sm:px-8 sm:pt-28">
          <div className="m3-linear-progress" />
          <Skeleton className="h-10 w-44 rounded-full bg-surface-container-highest" />
          <Skeleton className="h-14 max-w-xl rounded-full bg-surface-container-highest" />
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
      <SearchResults searchParams={props.searchParams} />
    </Suspense>
  );
}
