"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { Film, Tv, Search, Star, ArrowUpRight, Loader2 } from "lucide-react";
import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import { Badge } from "@/components/ui/badge";
import type { MediaItem } from "@/lib/types";
import { getMediaTitle, getMediaType, getMediaYear, tmdbPoster } from "@/lib/tmdb";

interface CommandSearchProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function CommandSearch({ open, onOpenChange }: CommandSearchProps) {
  const router = useRouter();
  const [query, setQuery] = React.useState("");
  const [results, setResults] = React.useState<MediaItem[]>([]);
  const [loading, setLoading] = React.useState(false);

  React.useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        onOpenChange(!open);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onOpenChange]);

  React.useEffect(() => {
    const trimmed = query.trim();
    if (!trimmed) {
      return;
    }

    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const res = await fetch(
          `/api/tmdb/search?q=${encodeURIComponent(trimmed)}`,
          { signal: controller.signal }
        );
        if (!res.ok) throw new Error("Search failed");
        const data = await res.json();
        setResults((data.results ?? []).slice(0, 10));
      } catch (err) {
        if ((err as Error).name !== "AbortError") {
          setResults([]);
        }
      } finally {
        setLoading(false);
      }
    }, 260);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [query]);

  const handleSelect = (item: MediaItem) => {
    const type = getMediaType(item);
    onOpenChange(false);
    setQuery("");
    router.push(`/${type}/${item.id}`);
  };

  const handleFullSearch = () => {
    if (!query.trim()) return;
    onOpenChange(false);
    router.push(`/search?q=${encodeURIComponent(query.trim())}`);
    setQuery("");
  };

  return (
    <CommandDialog
      open={open}
      onOpenChange={onOpenChange}
      title="Search Cinema"
      description="Search movies and series across TMDB"
      className="border-white/10 bg-[#0b0b0f]/95 backdrop-blur-2xl sm:max-w-xl"
    >
      <CommandInput
        placeholder="Search films, series, directors..."
        value={query}
        onValueChange={(val) => {
          setQuery(val);
          if (!val.trim()) {
            setResults([]);
            setLoading(false);
          }
        }}
        onKeyDown={(e) => {
          if (e.key === "Enter" && query.trim() && results.length === 0 && !loading) {
            handleFullSearch();
          }
        }}
      />
      <CommandList className="max-h-[420px]">
        {loading && (
          <div className="flex items-center justify-center gap-2 py-8 text-xs font-mono uppercase tracking-widest text-muted-foreground">
            <Loader2 className="h-3.5 w-3.5 animate-spin text-accent" />
            Searching catalog...
          </div>
        )}

        {!loading && query.trim() && results.length === 0 && (
          <CommandEmpty className="py-10 text-center text-sm text-muted-foreground">
            No titles found for &ldquo;{query}&rdquo;.
          </CommandEmpty>
        )}

        {!loading && !query.trim() && (
          <div className="px-4 py-8 text-center">
            <Search className="mx-auto mb-2.5 h-5 w-5 text-muted-foreground/60" />
            <p className="text-xs font-mono uppercase tracking-widest text-muted-foreground">
              Type to search movies &amp; series
            </p>
          </div>
        )}

        {!loading && results.length > 0 && (
          <CommandGroup heading="Results">
            {results.map((item) => {
              const type = getMediaType(item);
              const title = getMediaTitle(item);
              const year = getMediaYear(item);
              const poster = tmdbPoster(item.poster_path, "w342");

              return (
                <CommandItem
                  key={`${type}-${item.id}`}
                  value={`${title}-${item.id}`}
                  onSelect={() => handleSelect(item)}
                  className="group flex items-center gap-3.5 rounded-lg px-3 py-2.5 aria-selected:bg-white/6"
                >
                  <div className="relative h-12 w-8 shrink-0 overflow-hidden rounded bg-white/5 hairline-border">
                    {poster ? (
                      <Image
                        src={poster}
                        alt={title}
                        fill
                        sizes="32px"
                        className="object-cover"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center text-muted-foreground">
                        {type === "movie" ? (
                          <Film className="h-3.5 w-3.5" />
                        ) : (
                          <Tv className="h-3.5 w-3.5" />
                        )}
                      </div>
                    )}
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="truncate font-medium text-foreground">
                        {title}
                      </span>
                      {year && (
                        <span className="font-mono text-[11px] text-muted-foreground">
                          {year}
                        </span>
                      )}
                    </div>
                    <div className="mt-0.5 flex items-center gap-2 text-xs text-muted-foreground">
                      <Badge
                        variant="outline"
                        className="h-4 border-white/10 px-1.5 font-mono text-[10px] uppercase tracking-wider text-muted-foreground"
                      >
                        {type === "movie" ? "Film" : "Series"}
                      </Badge>
                      {item.vote_average > 0 && (
                        <span className="inline-flex items-center gap-1 font-mono text-[11px] text-accent">
                          <Star className="h-2.5 w-2.5 fill-accent text-accent" />
                          {item.vote_average.toFixed(1)}
                        </span>
                      )}
                    </div>
                  </div>

                  <ArrowUpRight className="h-4 w-4 text-muted-foreground opacity-0 transition-opacity group-aria-selected:opacity-100" />
                </CommandItem>
              );
            })}
            <CommandItem
              onSelect={handleFullSearch}
              className="mt-1 justify-center border-t border-white/6 py-2.5 text-xs font-mono uppercase tracking-wider text-accent"
            >
              View all results for &ldquo;{query}&rdquo;
            </CommandItem>
          </CommandGroup>
        )}
      </CommandList>
    </CommandDialog>
  );
}
