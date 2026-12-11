import { Suspense } from "react";
import { searchMulti } from "@/lib/tmdb";
import { MediaCard } from "@/components/media/media-card";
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
    <div className="mx-auto max-w-[1440px] px-4 pt-28 pb-16 sm:px-8">
      <div className="mb-8 space-y-4">
        <h1 className="font-heading text-3xl font-bold tracking-tight sm:text-4xl">
          {query ? (
            <>
              Results for <span className="text-accent">&ldquo;{query}&rdquo;</span>
            </>
          ) : (
            "Search"
          )}
        </h1>

        <form action="/search" method="GET" className="relative max-w-xl">
          <Search className="pointer-events-none absolute top-1/2 left-4 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <input
            type="search"
            name="q"
            defaultValue={query}
            placeholder="Search movies and series..."
            className="h-11 w-full rounded-full border border-white/12 bg-white/[0.04] pr-24 pl-11 text-sm text-foreground placeholder:text-muted-foreground focus:border-accent/50 focus:outline-none"
          />
          <button
            type="submit"
            className="absolute top-1.5 right-1.5 h-8 rounded-full bg-accent px-4 text-xs font-semibold text-accent-foreground transition-opacity hover:opacity-90"
          >
            Search
          </button>
        </form>
      </div>

      {!query && (
        <p className="py-16 text-center font-mono text-xs uppercase tracking-widest text-muted-foreground">
          Press ⌘K anywhere to search movies and series.
        </p>
      )}

      {query && data && data.results.length === 0 && (
        <p className="py-16 text-center text-sm text-muted-foreground">
          No movies or series matched &ldquo;{query}&rdquo;.
        </p>
      )}

      {data && data.results.length > 0 && (
        <div className="grid grid-cols-3 gap-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 xl:grid-cols-7 sm:gap-4">
          {data.results.map((item, idx) => (
            <MediaCard key={`${item.media_type}-${item.id}`} item={item} index={idx} />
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
        <div className="mx-auto max-w-[1440px] px-4 pt-28 pb-16 sm:px-8">
          <p className="font-mono text-xs text-muted-foreground">Searching...</p>
        </div>
      }
    >
      <SearchResults searchParams={props.searchParams} />
    </Suspense>
  );
}
