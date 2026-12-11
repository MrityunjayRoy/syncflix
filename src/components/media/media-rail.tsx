"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowRight, ChevronLeft, ChevronRight } from "lucide-react";
import type { MediaItem, MediaType } from "@/lib/types";
import { MediaCard } from "./media-card";
import { Button } from "@/components/ui/button";

interface MediaRailProps {
  indexLabel: string;
  title: string;
  subtitle?: string;
  items: MediaItem[];
  forcedType?: MediaType;
  viewAllHref?: string;
}

export function MediaRail({
  indexLabel,
  title,
  subtitle,
  items,
  forcedType,
  viewAllHref,
}: MediaRailProps) {
  const scrollRef = React.useRef<HTMLDivElement>(null);

  const scrollBy = (direction: "left" | "right") => {
    const el = scrollRef.current;
    if (!el) return;
    const distance = Math.max(el.clientWidth * 0.78, 320);
    el.scrollBy({
      left: direction === "left" ? -distance : distance,
      behavior: "smooth",
    });
  };

  if (!items || items.length === 0) return null;

  return (
    <section className="relative mx-auto max-w-[1440px] px-4 py-8 sm:px-8">
      {/* Editorial Section Header */}
      <div className="mb-6 flex items-end justify-between gap-4 border-b border-white/8 pb-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2.5">
            <span className="font-mono text-[11px] tracking-widest text-accent">
              {indexLabel}
            </span>
            <span className="h-px w-6 bg-white/15" />
            {subtitle && (
              <span className="font-mono text-[11px] uppercase tracking-widest text-muted-foreground">
                {subtitle}
              </span>
            )}
          </div>
          <h2 className="font-heading text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
            {title}
          </h2>
        </div>

        <div className="flex items-center gap-2">
          {viewAllHref && (
            <Link
              href={viewAllHref}
              className="mr-2 hidden items-center gap-1.5 font-mono text-xs uppercase tracking-wider text-muted-foreground transition-colors hover:text-accent sm:inline-flex"
            >
              Explore
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          )}
          <Button
            variant="outline"
            size="icon-sm"
            onClick={() => scrollBy("left")}
            className="rounded-full border-white/10 bg-white/[0.03] hover:border-white/25"
            aria-label={`Scroll ${title} left`}
          >
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <Button
            variant="outline"
            size="icon-sm"
            onClick={() => scrollBy("right")}
            className="rounded-full border-white/10 bg-white/[0.03] hover:border-white/25"
            aria-label={`Scroll ${title} right`}
          >
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {/* Horizontal Rail */}
      <div
        ref={scrollRef}
        className="no-scrollbar flex gap-4 overflow-x-auto overflow-y-hidden py-2 sm:gap-5"
      >
        {items.map((item, idx) => (
          <div
            key={`${forcedType ?? item.media_type ?? "m"}-${item.id}`}
            className="w-[130px] shrink-0 sm:w-[155px] lg:w-[175px]"
          >
            <MediaCard item={item} forcedType={forcedType} index={idx} />
          </div>
        ))}
      </div>
    </section>
  );
}
