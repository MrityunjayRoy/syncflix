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

interface HeroShowcaseProps {
  items: MediaItem[];
}

export function HeroShowcase({ items }: HeroShowcaseProps) {
  const featured = React.useMemo(
    () => items.filter((i) => i.backdrop_path).slice(0, 5),
    [items]
  );
  const [activeIdx, setActiveIdx] = React.useState(0);

  const current = featured[activeIdx] ?? featured[0];
  const type = current ? getMediaType(current) : "movie";
  const title = current ? getMediaTitle(current) : "";
  const year = current ? getMediaYear(current) : "";
  const backdrop = current ? tmdbBackdrop(current.backdrop_path, "original") : null;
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
    <section className="relative flex min-h-[84vh] w-full items-end overflow-hidden border-b border-white/8 pt-28 pb-16 sm:min-h-[88vh] sm:pb-20">
      {/* Background Backdrop Crossfade */}
      <AnimatePresence mode="wait">
        <motion.div
          key={current.id}
          initial={{ opacity: 0, scale: 1.05 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
          className="absolute inset-0 -z-10"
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
          {/* Multi-layered editorial obsidian vignette */}
          <div className="absolute inset-0 bg-gradient-to-t from-[#060608] via-[#060608]/55 to-[#060608]/30" />
          <div className="absolute inset-0 bg-gradient-to-r from-[#060608] via-[#060608]/65 to-transparent" />
          <div className="absolute inset-0 film-grain opacity-50" />
        </motion.div>
      </AnimatePresence>

      {/* Content */}
      <div className="mx-auto flex w-full max-w-[1440px] flex-col justify-between gap-10 px-4 sm:px-8 lg:flex-row lg:items-end">
        <AnimatePresence mode="wait">
          <motion.div
            key={current.id}
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
            className="max-w-2xl space-y-5"
          >
            {/* Meta row */}
            <div className="flex flex-wrap items-center gap-2.5">
              <Badge className="border-accent/40 bg-accent/15 font-mono text-[10px] uppercase tracking-widest text-accent">
                Featured {type === "movie" ? "Film" : "Series"}
              </Badge>
              {year && (
                <span className="font-mono text-xs text-muted-foreground">
                  {year}
                </span>
              )}
              {current.vote_average > 0 && (
                <span className="inline-flex items-center gap-1 font-mono text-xs text-accent">
                  <Star className="h-3 w-3 fill-accent text-accent" />
                  {current.vote_average.toFixed(1)}
                </span>
              )}
            </div>

            {/* Oversized Display Title */}
            <h1 className="font-heading text-4xl font-extrabold leading-[1.02] tracking-tight text-foreground sm:text-6xl lg:text-7xl">
              {title}
            </h1>

            {/* Overview */}
            <p className="line-clamp-3 max-w-xl text-sm leading-relaxed text-white/75 sm:text-base">
              {current.overview}
            </p>

            {/* Actions */}
            <div className="flex flex-wrap items-center gap-3 pt-2">
              <Button
                render={<Link href={`/watch/${type}/${current.id}`} />}
                size="lg"
                className="h-12 gap-2.5 rounded-full bg-accent px-7 text-sm font-semibold text-accent-foreground shadow-[0_0_40px_rgba(229,192,123,0.3)] transition-transform hover:scale-[1.02] hover:bg-accent/90"
              >
                <Play className="h-4 w-4 fill-current" />
                Watch Now
              </Button>

              <Button
                render={<Link href={`/${type}/${current.id}`} />}
                variant="outline"
                size="lg"
                className="h-12 gap-2 rounded-full border-white/15 bg-white/[0.05] px-6 text-sm text-foreground backdrop-blur-md hover:border-white/30 hover:bg-white/[0.1]"
              >
                <Info className="h-4 w-4" />
                Details
              </Button>

              <Button
                variant="outline"
                size="icon-lg"
                onClick={handleWatchlist}
                className="h-12 w-12 rounded-full border-white/15 bg-white/[0.05] text-foreground backdrop-blur-md hover:border-accent/50 hover:text-accent"
                aria-label="Toggle watchlist"
              >
                {saved ? (
                  <Check className="h-4 w-4 text-accent" />
                ) : (
                  <Bookmark className="h-4 w-4" />
                )}
              </Button>
            </div>
          </motion.div>
        </AnimatePresence>

        {/* Architectural Slide Selector */}
        <div className="flex items-center gap-2 self-start lg:self-end">
          {featured.map((item, idx) => {
            const isActive = idx === activeIdx;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveIdx(idx)}
                className={`group relative flex flex-col items-start gap-1.5 rounded-lg border px-3 py-2 text-left transition-all ${
                  isActive
                    ? "border-accent/50 bg-white/[0.08]"
                    : "border-white/10 bg-black/40 hover:border-white/25"
                }`}
              >
                <span
                  className={`font-mono text-[10px] ${
                    isActive ? "text-accent" : "text-muted-foreground"
                  }`}
                >
                  0{idx + 1}
                </span>
                <span className="hidden max-w-[90px] truncate text-[11px] font-medium text-foreground sm:block">
                  {getMediaTitle(item)}
                </span>
                {isActive && (
                  <motion.div
                    layoutId="hero-slide-bar"
                    className="h-0.5 w-full rounded-full bg-accent"
                  />
                )}
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}
