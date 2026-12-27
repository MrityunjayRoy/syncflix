"use client";

import * as React from "react";
import Link from "next/link";
import Image from "next/image";
import { AnimatePresence, motion } from "framer-motion";
import { Bookmark, Check, Info, Play, Star } from "lucide-react";
import type { MediaItem } from "@/lib/types";
import {
  getMediaTitle,
  getMediaType,
  getMediaYear,
  tmdbBackdrop,
} from "@/lib/tmdb";
import { toggleWatchlist } from "@/lib/storage";
import { useIsInWatchlist } from "@/lib/use-storage";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

interface HeroShowcaseProps {
  items: MediaItem[];
  logos?: Record<number, string | null>;
}

export function HeroShowcase({ items, logos }: HeroShowcaseProps) {
  const featured = React.useMemo(
    () => items.filter((i) => i.backdrop_path).slice(0, 5),
    [items]
  );
  const [activeIdx, setActiveIdx] = React.useState(0);

  const current = featured[activeIdx] ?? featured[0];
  const type = current ? getMediaType(current) : "movie";
  const title = current ? getMediaTitle(current) : "";
  const year = current ? getMediaYear(current) : "";
  const backdrop = current
    ? tmdbBackdrop(current.backdrop_path, "original")
    : null;
  const logoUrl = current ? (logos?.[current.id] ?? null) : null;
  const saved = useIsInWatchlist(current?.id ?? 0, type);

  React.useEffect(() => {
    if (featured.length <= 1) return;
    const timer = setInterval(() => {
      setActiveIdx((prev) => (prev + 1) % featured.length);
    }, 8000);
    return () => clearInterval(timer);
  }, [featured.length]);

  if (!current) return null;

  const handleWatchlist = () => {
    toggleWatchlist({
      id: current.id,
      mediaType: type,
      title,
      posterPath: current.poster_path,
      backdropPath: current.backdrop_path,
      voteAverage: current.vote_average,
      year,
    });
  };

  return (
    <section className="relative isolate flex min-h-[82vh] w-full items-end overflow-hidden pt-28 pb-14 sm:min-h-[86vh] sm:pb-18">
      {/* Background Backdrop Slide */}
      <AnimatePresence initial={false}>
        <motion.div
          key={current.id}
          initial={{ x: "100%" }}
          animate={{ x: 0 }}
          exit={{ x: "-100%" }}
          transition={{ duration: 0.7, ease: [0.2, 0, 0, 1] }}
          className="absolute inset-0 z-0"
        >
          {backdrop && (
            <Image
              src={backdrop}
              alt={title}
              fill
              priority
              sizes="100vw"
              className="object-cover object-center"
            />
          )}
          {/* Protective cinema scrim for legibility in both dark & light modes */}
          <div className="absolute inset-0 bg-gradient-to-r from-scrim/85 via-scrim/45 to-transparent" />
          <div className="absolute inset-0 bg-gradient-to-t from-scrim/90 via-scrim/35 to-scrim/25" />
          {/* Smooth M3 Surface merge at the bottom edge (taller seamless fade in dark mode, compact below-text transition in light mode) */}
          <div className="absolute inset-x-0 bottom-0 h-10 bg-gradient-to-t from-surface to-transparent dark:h-44 dark:via-surface/65" />
        </motion.div>
      </AnimatePresence>

      {/* Content */}
      <div className="relative z-10 mx-auto flex w-full max-w-[1440px] flex-col justify-between gap-6 px-4 sm:px-8 lg:flex-row lg:items-end">
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={current.id}
            initial={{ x: 40, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            exit={{ x: -40, opacity: 0 }}
            transition={{ duration: 0.45, ease: [0.2, 0, 0, 1] }}
            className="max-w-2xl space-y-4"
          >
            {/* M3 Tonal Metadata Chips */}
            <div className="flex flex-wrap items-center gap-2">
              <Badge
                variant="default"
                className="h-7 rounded-sm bg-primary-container px-3 m3-label-medium text-on-primary-container shadow-elevation-1"
              >
                {type === "movie" ? "Feature Film" : "Series"}
              </Badge>
              {year && (
                <span className="inline-flex h-7 items-center rounded-sm bg-surface-container-high px-2.5 m3-label-medium tabular-nums text-on-surface ring-1 ring-outline-variant shadow-elevation-1">
                  {year}
                </span>
              )}
              {current.vote_average > 0 && (
                <span className="inline-flex h-7 items-center gap-1 rounded-sm bg-surface-container-high px-2.5 m3-label-medium tabular-nums text-on-surface ring-1 ring-outline-variant shadow-elevation-1">
                  <Star className="h-3.5 w-3.5 fill-primary text-primary" />
                  {current.vote_average.toFixed(1)}
                </span>
              )}
            </div>

            {/* Title Logo or Fallback Display Headline */}
            {logoUrl ? (
              <Image
                src={logoUrl}
                alt={title}
                width={420}
                height={140}
                priority
                className="max-h-24 w-auto max-w-[300px] object-contain object-left drop-shadow-[0_4px_24px_rgba(0,0,0,0.6)] sm:max-h-32 sm:max-w-[440px]"
              />
            ) : (
              <h1 className="m3-display-small sm:m3-display-medium lg:m3-display-large text-white drop-shadow-sm">
                {title}
              </h1>
            )}

            {/* Overview */}
            <p className="line-clamp-3 max-w-xl m3-body-medium sm:m3-body-large text-white">
              {current.overview}
            </p>

            {/* M3 Expressive Action Row */}
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Button
                render={<Link href={`/watch/${type}/${current.id}`} />}
                variant="filled"
                size="xl"
                className="h-12 sm:h-14 rounded-full px-7 m3-label-large shadow-elevation-3"
              >
                <Play className="h-4.5 w-4.5 fill-current" />
                Watch Now
              </Button>

              <Button
                render={<Link href={`/${type}/${current.id}`} />}
                variant="tonal"
                size="xl"
                className="h-12 sm:h-14 rounded-full bg-secondary-container px-6 m3-label-large text-on-secondary-container shadow-elevation-2"
              >
                <Info className="h-4.5 w-4.5" />
                Details
              </Button>

              <Button
                variant="ghost"
                size="icon-lg"
                onClick={handleWatchlist}
                className={cn(
                  "h-12 w-12 sm:h-14 sm:w-14 shadow-elevation-2 transition-[border-radius,background-color,color,transform] duration-250",
                  saved
                    ? "rounded-lg bg-primary-container text-on-primary-container"
                    : "rounded-full bg-surface-container-high text-on-surface ring-1 ring-outline hover:bg-surface-container-highest"
                )}
                aria-label={saved ? "Remove from watchlist" : "Add to watchlist"}
                aria-pressed={saved}
              >
                {saved ? (
                  <Check className="h-5 w-5" />
                ) : (
                  <Bookmark className="h-5 w-5" />
                )}
              </Button>
            </div>
          </motion.div>
        </AnimatePresence>

        {/* M3 Capsule Pagination Indicator */}
        <div className="flex items-center gap-1.5 self-start rounded-full bg-surface-container-high p-2 shadow-elevation-1 ring-1 ring-outline-variant lg:self-end">
          {featured.map((item, idx) => {
            const isActive = idx === activeIdx;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveIdx(idx)}
                aria-label={`Show slide ${idx + 1}: ${getMediaTitle(item)}`}
                aria-current={isActive ? "true" : undefined}
                className={cn(
                  "h-2.5 rounded-full transition-all duration-300 m3-ease-emphasized focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary",
                  isActive
                    ? "w-7 bg-primary"
                    : "w-2.5 bg-outline hover:bg-on-surface"
                )}
              />
            );
          })}
        </div>
      </div>
    </section>
  );
}
