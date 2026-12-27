import { Suspense } from "react";
import {
  getNowPlayingMovies,
  getPopular,
  getTopRated,
  getTrending,
  getMediaLogo,
  getMediaType,
} from "@/lib/tmdb";
import { HeroShowcase } from "@/components/media/hero-showcase";
import { MediaRail } from "@/components/media/media-rail";
import { ContinueWatchingRail } from "@/components/media/continue-watching-rail";
import { Skeleton } from "@/components/ui/skeleton";

async function HomeContent() {
  const [trending, nowPlaying, topMovies, popularTv, topTv] = await Promise.all([
    getTrending("all", "week"),
    getNowPlayingMovies(1),
    getTopRated("movie", 1),
    getPopular("tv", 1),
    getTopRated("tv", 1),
  ]);

  const featured = trending.filter((i) => i.backdrop_path).slice(0, 5);
  const logoEntries = await Promise.all(
    featured.map(async (item) => [
      item.id,
      await getMediaLogo(getMediaType(item), item.id),
    ] as const)
  );
  const logos = Object.fromEntries(logoEntries);

  return (
    <>
      <HeroShowcase items={trending} logos={logos} />

      <div className="space-y-1 pb-8">
        <ContinueWatchingRail />

        <MediaRail
          title="Trending This Week"
          items={trending}
        />

        <MediaRail
          title="Now in Cinemas"
          items={nowPlaying}
          forcedType="movie"
          viewAllHref="/browse?type=movie"
        />

        <MediaRail
          title="Acclaimed Cinema"
          items={topMovies.results}
          forcedType="movie"
          viewAllHref="/browse?type=movie&sort=vote_average.desc"
        />

        <MediaRail
          title="Essential Series"
          items={popularTv.results}
          forcedType="tv"
          viewAllHref="/browse?type=tv"
        />

        <MediaRail
          title="Prestige Television"
          items={topTv.results}
          forcedType="tv"
          viewAllHref="/browse?type=tv&sort=vote_average.desc"
        />
      </div>
    </>
  );
}

function HomeFallback() {
  return (
    <div className="space-y-6 pb-12">
      <div className="relative h-[78vh] w-full bg-surface-container-low">
        <div className="m3-linear-progress absolute inset-x-0 top-20" />
        <div className="mx-auto flex h-full max-w-[1440px] flex-col justify-end gap-4 px-4 pb-14 sm:px-8">
          <div className="flex gap-2">
            <Skeleton className="h-7 w-24 rounded-sm bg-surface-container-highest" />
            <Skeleton className="h-7 w-16 rounded-sm bg-surface-container-highest" />
          </div>
          <Skeleton className="h-12 w-72 rounded-lg bg-surface-container-highest sm:w-96" />
          <Skeleton className="h-5 w-full max-w-lg rounded-full bg-surface-container-highest" />
          <div className="flex gap-3 pt-1">
            <Skeleton className="h-12 w-40 rounded-full bg-surface-container-highest" />
            <Skeleton className="h-12 w-32 rounded-full bg-surface-container-highest" />
          </div>
        </div>
      </div>
      <div className="mx-auto max-w-[1440px] space-y-4 px-4 sm:px-8">
        <Skeleton className="h-8 w-56 rounded-full bg-surface-container-highest" />
        <div className="flex gap-3.5 overflow-hidden">
          {Array.from({ length: 8 }).map((_, i) => (
            <Skeleton
              key={i}
              className="aspect-[2/3] w-[155px] shrink-0 rounded-lg bg-surface-container-highest"
            />
          ))}
        </div>
      </div>
    </div>
  );
}

export default function HomePage() {
  return (
    <Suspense fallback={<HomeFallback />}>
      <HomeContent />
    </Suspense>
  );
}
