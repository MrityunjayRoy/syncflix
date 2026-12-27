"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { RotateCcw, SlidersHorizontal } from "lucide-react";
import type { Genre, MediaType } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export const DISCOVER_SORT_OPTIONS = [
  { value: "popularity.desc", label: "Most Popular" },
  { value: "vote_average.desc", label: "Highest Rated" },
  { value: "release_date.desc", label: "Newest First" },
  { value: "vote_count.desc", label: "Most Voted" },
  { value: "title.asc", label: "Title (A–Z)" },
] as const;

export const DISCOVER_ERA_OPTIONS = [
  { value: "all", label: "Any Year" },
  { value: "2026", label: "2026" },
  { value: "2025", label: "2025" },
  { value: "2024", label: "2024" },
  { value: "2023", label: "2023" },
  { value: "2022", label: "2022" },
  { value: "2021", label: "2021" },
  { value: "2020", label: "2020" },
  { value: "2010s", label: "2010s" },
  { value: "2000s", label: "2000s" },
  { value: "1990s", label: "1990s" },
  { value: "classic", label: "Pre-1990" },
] as const;

export const DISCOVER_RATING_OPTIONS = [
  { value: "all", label: "Any Rating" },
  { value: "9", label: "9.0+ Masterpiece" },
  { value: "8", label: "8.0+ Acclaimed" },
  { value: "7", label: "7.0+ Great" },
  { value: "6", label: "6.0+ Good" },
] as const;

export const DISCOVER_LANGUAGE_OPTIONS = [
  { value: "all", label: "All Languages" },
  { value: "en", label: "English" },
  { value: "ja", label: "Japanese" },
  { value: "ko", label: "Korean" },
  { value: "es", label: "Spanish" },
  { value: "fr", label: "French" },
  { value: "de", label: "German" },
  { value: "hi", label: "Hindi" },
  { value: "it", label: "Italian" },
] as const;

export const DISCOVER_RUNTIME_OPTIONS = [
  { value: "all", label: "Any Length" },
  { value: "short", label: "Short (< 90m)" },
  { value: "standard", label: "Standard (90–120m)" },
  { value: "feature", label: "Feature (120–150m)" },
  { value: "epic", label: "Epic (150m+)" },
] as const;

interface DiscoverFiltersProps {
  type: MediaType;
  genres: Genre[];
  genre: string;
  sort: string;
  era: string;
  rating: string;
  language: string;
  runtime: string;
}

export function DiscoverFilters({
  type,
  genres,
  genre,
  sort,
  era,
  rating,
  language,
  runtime,
}: DiscoverFiltersProps) {
  const router = useRouter();

  const updateFilter = (key: string, val: string | null) => {
    if (!val) return;
    const sp = new URLSearchParams();
    const next = {
      type,
      genre,
      sort,
      era,
      rating,
      language,
      runtime,
      [key]: val,
    };

    if (next.type !== "movie") sp.set("type", next.type);
    if (next.genre && next.genre !== "all") sp.set("genre", next.genre);
    if (next.sort && next.sort !== "popularity.desc") sp.set("sort", next.sort);
    if (next.era && next.era !== "all") sp.set("era", next.era);
    if (next.rating && next.rating !== "all") sp.set("rating", next.rating);
    if (next.language && next.language !== "all")
      sp.set("language", next.language);
    if (next.runtime && next.runtime !== "all") sp.set("runtime", next.runtime);

    const qs = sp.toString();
    router.push(qs ? `/discover?${qs}` : "/discover");
  };

  const activeCount = [
    genre !== "all",
    sort !== "popularity.desc",
    era !== "all",
    rating !== "all",
    language !== "all",
    runtime !== "all",
  ].filter(Boolean).length;

  const genreLabel =
    genre === "all"
      ? "All Genres"
      : (genres.find((g) => String(g.id) === genre)?.name ?? "All Genres");
  const sortLabel =
    DISCOVER_SORT_OPTIONS.find((o) => o.value === sort)?.label ??
    "Most Popular";
  const eraLabel =
    DISCOVER_ERA_OPTIONS.find((o) => o.value === era)?.label ?? "Any Year";
  const ratingLabel =
    DISCOVER_RATING_OPTIONS.find((o) => o.value === rating)?.label ??
    "Any Rating";
  const languageLabel =
    DISCOVER_LANGUAGE_OPTIONS.find((o) => o.value === language)?.label ??
    "All Languages";
  const runtimeLabel =
    DISCOVER_RUNTIME_OPTIONS.find((o) => o.value === runtime)?.label ??
    "Any Length";

  return (
    <div className="mb-7 rounded-2xl border border-outline-variant bg-surface-container-low p-4 shadow-elevation-1 sm:p-5">
      <div className="mb-3.5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary-container text-on-primary-container">
            <SlidersHorizontal className="h-4 w-4" />
          </span>
          <span className="m3-title-small text-on-surface">Filters</span>
          {activeCount > 0 && (
            <Badge variant="tonal" className="rounded-full px-2.5 tabular-nums">
              {activeCount} active
            </Badge>
          )}
        </div>

        {activeCount > 0 && (
          <Button
            variant="text"
            size="sm"
            onClick={() =>
              router.push(type === "tv" ? "/discover?type=tv" : "/discover")
            }
            className="h-8 gap-1.5 rounded-full px-3"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset Filters
          </Button>
        )}
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-6">
        {/* Genre */}
        <div className="space-y-1.5">
          <label className="m3-label-small block px-1 text-on-surface-variant">
            Genre
          </label>
          <Select
            value={genre}
            onValueChange={(val) => updateFilter("genre", val)}
          >
            <SelectTrigger className="w-full">
              <SelectValue>{genreLabel}</SelectValue>
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Genres</SelectItem>
              {genres.map((g) => (
                <SelectItem key={g.id} value={String(g.id)}>
                  {g.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {/* Sort */}
        <div className="space-y-1.5">
          <label className="m3-label-small block px-1 text-on-surface-variant">
            Sort By
          </label>
          <Select
            value={sort}
            onValueChange={(val) => updateFilter("sort", val)}
          >
            <SelectTrigger className="w-full">
              <SelectValue>{sortLabel}</SelectValue>
            </SelectTrigger>
            <SelectContent>
              {DISCOVER_SORT_OPTIONS.map((opt) => (
                <SelectItem key={opt.value} value={opt.value}>
                  {opt.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {/* Release Year / Era */}
        <div className="space-y-1.5">
          <label className="m3-label-small block px-1 text-on-surface-variant">
            Release Era
          </label>
          <Select
            value={era}
            onValueChange={(val) => updateFilter("era", val)}
          >
            <SelectTrigger className="w-full">
              <SelectValue>{eraLabel}</SelectValue>
            </SelectTrigger>
            <SelectContent>
              {DISCOVER_ERA_OPTIONS.map((opt) => (
                <SelectItem key={opt.value} value={opt.value}>
                  {opt.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {/* Minimum Rating */}
        <div className="space-y-1.5">
          <label className="m3-label-small block px-1 text-on-surface-variant">
            Minimum Rating
          </label>
          <Select
            value={rating}
            onValueChange={(val) => updateFilter("rating", val)}
          >
            <SelectTrigger className="w-full">
              <SelectValue>{ratingLabel}</SelectValue>
            </SelectTrigger>
            <SelectContent>
              {DISCOVER_RATING_OPTIONS.map((opt) => (
                <SelectItem key={opt.value} value={opt.value}>
                  {opt.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {/* Language */}
        <div className="space-y-1.5">
          <label className="m3-label-small block px-1 text-on-surface-variant">
            Language
          </label>
          <Select
            value={language}
            onValueChange={(val) => updateFilter("language", val)}
          >
            <SelectTrigger className="w-full">
              <SelectValue>{languageLabel}</SelectValue>
            </SelectTrigger>
            <SelectContent>
              {DISCOVER_LANGUAGE_OPTIONS.map((opt) => (
                <SelectItem key={opt.value} value={opt.value}>
                  {opt.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {/* Runtime */}
        <div className="space-y-1.5">
          <label className="m3-label-small block px-1 text-on-surface-variant">
            Runtime
          </label>
          <Select
            value={runtime}
            onValueChange={(val) => updateFilter("runtime", val)}
          >
            <SelectTrigger className="w-full">
              <SelectValue>{runtimeLabel}</SelectValue>
            </SelectTrigger>
            <SelectContent>
              {DISCOVER_RUNTIME_OPTIONS.map((opt) => (
                <SelectItem key={opt.value} value={opt.value}>
                  {opt.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>
    </div>
  );
}
