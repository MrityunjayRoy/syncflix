"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import {
  Film,
  Tv,
  Search,
  Star,
  ArrowUpRight,
  Tag,
  X,
} from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import type { MediaItem, Genre } from "@/lib/types";
import { getMediaTitle, getMediaType, getMediaYear, tmdbPoster } from "@/lib/tmdb";

const MOVIE_GENRES: Genre[] = [
  { id: 28, name: "Action" },
  { id: 12, name: "Adventure" },
  { id: 16, name: "Animation" },
  { id: 35, name: "Comedy" },
  { id: 80, name: "Crime" },
  { id: 99, name: "Documentary" },
  { id: 18, name: "Drama" },
  { id: 10751, name: "Family" },
  { id: 14, name: "Fantasy" },
  { id: 36, name: "History" },
  { id: 27, name: "Horror" },
  { id: 10402, name: "Music" },
  { id: 9648, name: "Mystery" },
  { id: 10749, name: "Romance" },
  { id: 878, name: "Science Fiction" },
  { id: 10770, name: "TV Movie" },
  { id: 53, name: "Thriller" },
  { id: 10752, name: "War" },
  { id: 37, name: "Western" },
];

const TV_GENRES: Genre[] = [
  { id: 10759, name: "Action & Adventure" },
  { id: 16, name: "Animation" },
  { id: 35, name: "Comedy" },
  { id: 80, name: "Crime" },
  { id: 99, name: "Documentary" },
  { id: 18, name: "Drama" },
  { id: 10751, name: "Family" },
  { id: 10762, name: "Kids" },
  { id: 9648, name: "Mystery" },
  { id: 10763, name: "News" },
  { id: 10764, name: "Reality" },
  { id: 10765, name: "Sci-Fi & Fantasy" },
  { id: 10766, name: "Soap" },
  { id: 10767, name: "Talk" },
  { id: 10768, name: "War & Politics" },
  { id: 37, name: "Western" },
];

interface GenreMatch {
  id: number;
  label: string;
  mediaType: "movie" | "tv";
}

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

  const genreMatches = React.useMemo<GenreMatch[]>(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    const movies: GenreMatch[] = MOVIE_GENRES.filter((g) =>
      g.name.toLowerCase().includes(q)
    ).map((g) => ({
      id: g.id,
      label: `${g.name} Movies`,
      mediaType: "movie",
    }));
    const tv: GenreMatch[] = TV_GENRES.filter((g) =>
      g.name.toLowerCase().includes(q)
    ).map((g) => ({
      id: g.id,
      label: `${g.name} Series`,
      mediaType: "tv",
    }));
    return [...movies, ...tv].slice(0, 6);
  }, [query]);

  const handleSelectGenre = (genre: GenreMatch) => {
    onOpenChange(false);
    setQuery("");
    router.push(`/browse?type=${genre.mediaType}&genre=${genre.id}`);
  };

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
        className="top-[14%] translate-y-0 gap-0 overflow-hidden rounded-3xl bg-surface-container-high p-0 shadow-elevation-4 ring-1 ring-outline-variant sm:max-w-xl"
      >
        <DialogHeader className="sr-only">
          <DialogTitle>Search Cinema</DialogTitle>
          <DialogDescription>Search movies and series across TMDB</DialogDescription>
        </DialogHeader>

        {/* M3 Search View Header */}
        <div className="flex h-15 items-center gap-3 border-b border-outline-variant px-5">
          <Search className="h-5 w-5 shrink-0 text-on-surface-variant" />
          <input
            autoFocus
            type="text"
            placeholder="Search movies, series, or genres..."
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
            className="m3-body-large w-full bg-transparent text-on-surface placeholder:text-on-surface-variant focus:outline-none"
          />
          {query && (
            <button
              type="button"
              onClick={() => {
                setQuery("");
                setResults([]);
                setLoading(false);
              }}
              aria-label="Clear search"
              className="m3-state-layer flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-on-surface-variant hover:text-on-surface focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        {/* M3 Linear Progress Bar while fetching */}
        {loading && <div className="m3-linear-progress" />}

        <div className="max-h-[430px] overflow-y-auto p-3">
          {!loading && !query.trim() && (
            <div className="flex flex-col items-center justify-center gap-2.5 py-10 text-center">
              <span className="flex h-12 w-12 items-center justify-center rounded-lg bg-secondary-container text-on-secondary-container">
                <Search className="h-5 w-5" />
              </span>
              <p className="m3-title-small text-on-surface">
                Discover films, series &amp; genres
              </p>
              <p className="m3-body-small text-on-surface-variant">
                Start typing a title or try a genre like Action, Sci-Fi, or Drama
              </p>
            </div>
          )}

          {!loading &&
            query.trim() &&
            results.length === 0 &&
            genreMatches.length === 0 && (
              <p className="m3-body-medium py-10 text-center text-on-surface-variant">
                No titles found for &ldquo;{query}&rdquo;.
              </p>
            )}

          {/* M3 Genre Assist Chips */}
          {genreMatches.length > 0 && (
            <div className="mb-3 space-y-2 px-1">
              <p className="m3-label-medium px-1 text-on-surface-variant">
                Genres
              </p>
              <div className="flex flex-wrap gap-2">
                {genreMatches.map((genre) => (
                  <button
                    key={`${genre.mediaType}-${genre.id}`}
                    type="button"
                    onClick={() => handleSelectGenre(genre)}
                    className="m3-state-layer m3-label-medium inline-flex h-9 items-center gap-2 rounded-sm border border-outline bg-surface-container px-3 text-on-surface transition-colors hover:bg-secondary-container hover:text-on-secondary-container focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                  >
                    <Tag className="h-3.5 w-3.5 text-primary" />
                    <span>{genre.label}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* M3 List Items for Media Matches */}
          {!loading && results.length > 0 && (
            <div className="space-y-1">
              <p className="m3-label-medium px-2 py-1 text-on-surface-variant">
                Titles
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
                    className="m3-state-layer group flex w-full items-center gap-3.5 rounded-lg px-2.5 py-2 text-left transition-colors hover:bg-surface-container-highest focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                  >
                    <div className="relative h-14 w-9.5 shrink-0 overflow-hidden rounded-md bg-surface-container">
                      {poster ? (
                        <Image
                          src={poster}
                          alt={title}
                          fill
                          sizes="40px"
                          className="object-cover"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center text-on-surface-variant">
                          {type === "movie" ? (
                            <Film className="h-4 w-4" />
                          ) : (
                            <Tv className="h-4 w-4" />
                          )}
                        </div>
                      )}
                    </div>

                    <div className="min-w-0 flex-1 space-y-1">
                      <p className="m3-title-small truncate text-on-surface">
                        {title}
                      </p>
                      <div className="m3-body-small flex flex-wrap items-center gap-2 text-on-surface-variant">
                        {year && <span className="tabular-nums">{year}</span>}
                        <Badge
                          variant="tonal"
                          className="m3-label-small h-5 rounded-xs px-2"
                        >
                          {type === "movie" ? "Film" : "Series"}
                        </Badge>
                        {item.vote_average > 0 && (
                          <span className="m3-label-medium inline-flex items-center gap-1 rounded-xs bg-surface-container px-1.5 py-0.5 tabular-nums text-on-surface">
                            <Star className="h-3 w-3 fill-primary text-primary" />
                            {item.vote_average.toFixed(1)}
                          </span>
                        )}
                      </div>
                    </div>

                    <ArrowUpRight className="h-4 w-4 shrink-0 text-on-surface-variant transition-colors group-hover:text-on-surface" />
                  </button>
                );
              })}

              <button
                type="button"
                onClick={handleFullSearch}
                className="m3-state-layer m3-label-large mt-2 flex w-full items-center justify-center gap-2 rounded-full bg-secondary-container py-2.5 text-on-secondary-container transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
              >
                View all results for &ldquo;{query}&rdquo;
                <ArrowUpRight className="h-3.5 w-3.5" />
              </button>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
