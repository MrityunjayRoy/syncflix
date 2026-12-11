"use client";

import * as React from "react";
import { Bookmark, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { toggleWatchlist } from "@/lib/storage";
import { useIsInWatchlist } from "@/lib/use-storage";
import type { MediaType } from "@/lib/types";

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
      variant="outline"
      size="lg"
      onClick={handleClick}
      className="h-12 gap-2 rounded-full border-white/15 bg-white/[0.04] px-6 text-sm backdrop-blur-md hover:border-accent/50 hover:text-accent"
    >
      {saved ? (
        <>
          <Check className="h-4 w-4 text-accent" />
          In Watchlist
        </>
      ) : (
        <>
          <Bookmark className="h-4 w-4" />
          Add to Watchlist
        </>
      )}
    </Button>
  );
}
