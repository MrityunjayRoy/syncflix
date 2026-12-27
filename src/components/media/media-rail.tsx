"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowRight, ChevronLeft, ChevronRight } from "lucide-react";
import type { MediaItem, MediaType } from "@/lib/types";
import { MediaCard } from "./media-card";
import { Button } from "@/components/ui/button";

interface MediaRailProps {
  indexLabel?: string;
  title: string;
  subtitle?: string;
  items: MediaItem[];
  forcedType?: MediaType;
  viewAllHref?: string;
}

export function MediaRail({
  title,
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
    <section className="relative mx-auto max-w-[1440px] px-4 py-4 sm:px-8">
      {/* Material 3 Section Header */}
      <div className="mb-3.5 flex items-center justify-between gap-4">
        <h2 className="m3-headline-small sm:m3-headline-medium text-on-surface">
          {title}
        </h2>

        <div className="flex items-center gap-2">
          {viewAllHref && (
            <Button
              render={<Link href={viewAllHref} />}
              variant="tonal"
              size="sm"
              className="hidden h-9 gap-1.5 rounded-full px-4 m3-label-large sm:inline-flex"
            >
              Explore
              <ArrowRight className="h-3.5 w-3.5" />
            </Button>
          )}
          <div className="flex items-center gap-1 rounded-full border border-outline bg-surface-container-high p-1">
            <Button
              variant="ghost"
              size="icon-xs"
              onClick={() => scrollBy("left")}
              className="m3-state-layer h-8 w-8 rounded-full text-on-surface-variant hover:bg-surface-container-highest hover:text-on-surface"
              aria-label={`Scroll ${title} left`}
            >
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <Button
              variant="ghost"
              size="icon-xs"
              onClick={() => scrollBy("right")}
              className="m3-state-layer h-8 w-8 rounded-full text-on-surface-variant hover:bg-surface-container-highest hover:text-on-surface"
              aria-label={`Scroll ${title} right`}
            >
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </div>

      {/* Horizontal Rail */}
      <div
        ref={scrollRef}
        className="no-scrollbar flex gap-3 overflow-x-auto overflow-y-hidden py-1 sm:gap-3.5"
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
