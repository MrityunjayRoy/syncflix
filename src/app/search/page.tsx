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
      <div className="mb-8 border-b border-white/8 pb-6">
        <div className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-widest text-accent">
          <Search className="h-3.5 w-3.5" />
          Search Results
        </div>
        <h1 className="mt-2 font-heading text-3xl font-bold tracking-tight sm:text-4xl">
          {query ? (
            <>
              Results for <span className="text-accent">&ldquo;{query}&rdquo;</span>
            </>
          ) : (
            "Search the Catalog"
          )}
        </h1>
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
