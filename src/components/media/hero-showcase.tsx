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
  const backdrop = current ? tmdbBackdrop(current.backdrop_path, "original") : null;
  const logoUrl = current ? logos?.[current.id] ?? null : null;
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
    <section className="relative isolate flex min-h-[84vh] w-full items-end overflow-hidden pt-28 pb-16 sm:min-h-[88vh] sm:pb-20">
      {/* Background Backdrop Slide */}
      <AnimatePresence initial={false}>
        <motion.div
          key={current.id}
          initial={{ x: "100%" }}
          animate={{ x: 0 }}
          exit={{ x: "-100%" }}
          transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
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
          {/* Bottom fade into page background */}
          <div className="absolute inset-0 bg-gradient-to-t from-[#060608] via-transparent to-transparent" />
        </motion.div>
      </AnimatePresence>

      {/* Content */}
      <div className="relative z-10 mx-auto flex w-full max-w-[1440px] flex-col justify-between gap-6 px-4 sm:px-8 lg:flex-row lg:items-end">
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={current.id}
            initial={{ x: 48, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            exit={{ x: -48, opacity: 0 }}
            transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
            className="max-w-2xl space-y-3.5"
          >
            {/* Title Logo or Fallback Text */}
            {logoUrl ? (
              <Image
                src={logoUrl}
                alt={title}
                width={420}
                height={140}
                priority
                className="max-h-24 max-w-[300px] w-auto object-contain object-left sm:max-h-32 sm:max-w-[440px]"
              />
            ) : (
              <h1 className="font-heading text-4xl font-extrabold leading-[1.02] tracking-tight text-foreground sm:text-6xl lg:text-7xl">
                {title}
              </h1>
            )}

            {/* Overview */}
            <p className="line-clamp-3 max-w-xl text-sm font-medium leading-relaxed text-white/85 sm:text-base">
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

        {/* Dot Pagination */}
        <div className="flex items-center gap-2 self-start lg:self-end">
          {featured.map((item, idx) => {
            const isActive = idx === activeIdx;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveIdx(idx)}
                aria-label={`Show slide ${idx + 1}: ${getMediaTitle(item)}`}
                aria-current={isActive ? "true" : undefined}
                className={`h-2 rounded-full transition-all duration-300 ${
                  isActive
                    ? "w-6 bg-accent"
                    : "w-2 bg-white/30 hover:bg-white/60"
                }`}
              />
            );
          })}
        </div>
      </div>
    </section>
  );
}
