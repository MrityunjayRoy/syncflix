"use client";

import * as React from "react";
import { Bookmark, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { toggleWatchlist } from "@/lib/storage";
import { useIsInWatchlist } from "@/lib/use-storage";
import type { MediaType } from "@/lib/types";
import { cn } from "@/lib/utils";

interface WatchlistButtonProps {
  id: number;
  mediaType: MediaType;
  title: string;
  posterPath: string | null;
  backdropPath: string | null;
  voteAverage: number;
  year: string;
}

export function WatchlistButton(props: WatchlistButtonProps) {
  const saved = useIsInWatchlist(props.id, props.mediaType);

  const handleClick = () => {
    toggleWatchlist(props);
  };

  return (
    <Button
      variant={saved ? "default" : "tonal"}
      size="xl"
      onClick={handleClick}
      aria-pressed={saved}
      className={cn(
        "m3-state-layer h-12 sm:h-14 gap-2 px-6 m3-label-large shadow-elevation-2 transition-[border-radius,background-color,color,transform] duration-250",
        saved
          ? "rounded-lg bg-primary-container text-on-primary-container hover:bg-primary-container"
          : "rounded-full bg-secondary-container text-on-secondary-container"
      )}
    >
      {saved ? (
        <>
          <Check className="h-4.5 w-4.5" />
          In Watchlist
        </>
      ) : (
        <>
          <Bookmark className="h-4.5 w-4.5" />
          Add to Watchlist
        </>
      )}
    </Button>
  );
}
