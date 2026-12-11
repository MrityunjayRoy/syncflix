"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { Film, Tv, Search, Star, ArrowUpRight, Loader2 } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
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
    if (!trimmed) return;

    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const res = await fetch(
          `/api/tmdb/search?q=${encodeURIComponent(trimmed)}`,
          { signal: controller.signal }
        );
        const data = await res.json();
        setResults((data.results ?? []).slice(0, 8));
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
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        showCloseButton={false}
        className="top-1/3 translate-y-0 overflow-hidden rounded-xl border-white/10 bg-[#0b0b0f]/95 p-0 backdrop-blur-2xl sm:max-w-xl"
      >
        <DialogHeader className="sr-only">
          <DialogTitle>Search Cinema</DialogTitle>
          <DialogDescription>Search movies and series across TMDB</DialogDescription>
        </DialogHeader>

        <div className="flex items-center gap-2.5 border-b border-white/10 px-4 py-3">
          <Search className="h-4 w-4 shrink-0 text-muted-foreground" />
          <input
            autoFocus
            type="text"
            placeholder="Search films, series, directors..."
            value={query}
            onChange={(e) => {
              const val = e.target.value;
              setQuery(val);
              if (!val.trim()) {
                setResults([]);
                setLoading(false);
              }
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter" && query.trim() && results.length === 0) {
                e.preventDefault();
                handleFullSearch();
              }
            }}
            className="w-full bg-transparent text-sm text-foreground placeholder:text-muted-foreground focus:outline-none"
          />
        </div>

        <div className="max-h-[420px] overflow-y-auto p-2">
          {loading && (
            <div className="flex items-center justify-center gap-2 py-8 text-xs uppercase tracking-widest text-muted-foreground">
              <Loader2 className="h-4 w-4 animate-spin text-accent" />
              Searching TMDB...
            </div>
          )}

          {!loading && !query.trim() && (
            <div className="flex flex-col items-center justify-center gap-2 py-10 text-center">
              <Search className="h-5 w-5 text-accent/70" />
              <p className="text-xs uppercase tracking-widest text-muted-foreground">
                Type a movie or TV series title
              </p>
            </div>
          )}

          {!loading && query.trim() && results.length === 0 && (
            <p className="py-8 text-center text-sm text-muted-foreground">
              No titles found for &ldquo;{query}&rdquo;.
            </p>
          )}

          {!loading && results.length > 0 && (
            <div className="space-y-1">
              <p className="px-2 py-1.5 text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                Matches
              </p>
              {results.map((item) => {
                const type = getMediaType(item);
                const title = getMediaTitle(item);
                const year = getMediaYear(item);
                const poster = tmdbPoster(item.poster_path, "w342");

                return (
                  <button
                    key={`${type}-${item.id}`}
                    type="button"
                    onClick={() => handleSelect(item)}
                    className="group flex w-full items-center gap-3 rounded-lg px-2 py-2 text-left transition-colors hover:bg-white/[0.06]"
                  >
                    <div className="relative h-12 w-8 shrink-0 overflow-hidden rounded bg-white/5">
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
                      <p className="truncate text-sm font-medium text-foreground">
                        {title}
                      </p>
                      <div className="flex items-center gap-2 text-xs text-muted-foreground">
                        {year && <span>{year}</span>}
                        <Badge
                          variant="outline"
                          className="h-4 border-white/10 px-1.5 text-[10px] uppercase tracking-wider text-muted-foreground"
                        >
                          {type === "movie" ? "Film" : "Series"}
                        </Badge>
                        {item.vote_average > 0 && (
                          <span className="inline-flex items-center gap-1 text-[11px] text-accent">
                            <Star className="h-2.5 w-2.5 fill-accent text-accent" />
                            {item.vote_average.toFixed(1)}
                          </span>
                        )}
                      </div>
                    </div>

                    <ArrowUpRight className="h-4 w-4 text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100" />
                  </button>
                );
              })}
              <button
                type="button"
                onClick={handleFullSearch}
                className="mt-1 flex w-full items-center justify-center border-t border-white/6 py-2.5 text-xs uppercase tracking-wider text-accent transition-colors hover:bg-white/[0.04]"
              >
                View all results for &ldquo;{query}&rdquo;
              </button>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
