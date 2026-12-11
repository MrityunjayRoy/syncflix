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

      <div className="space-y-2 pb-10">
        <ContinueWatchingRail />

        <MediaRail
          indexLabel="01"
          title="Trending This Week"
          subtitle="Global Pulse"
          items={trending}
        />

        <MediaRail
          indexLabel="02"
          title="Now in Cinemas"
          subtitle="Latest Releases"
          items={nowPlaying}
          forcedType="movie"
          viewAllHref="/browse?type=movie"
        />

        <MediaRail
          indexLabel="03"
          title="Acclaimed Cinema"
          subtitle="Top Rated Films"
          items={topMovies.results}
          forcedType="movie"
          viewAllHref="/browse?type=movie&sort=vote_average.desc"
        />

        <MediaRail
          indexLabel="04"
          title="Essential Series"
          subtitle="Popular Television"
          items={popularTv.results}
          forcedType="tv"
          viewAllHref="/browse?type=tv"
        />

        <MediaRail
          indexLabel="05"
          title="Prestige Television"
          subtitle="Highest Rated Series"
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
    <div className="space-y-10 pt-24">
      <Skeleton className="h-[75vh] w-full bg-white/5" />
      <div className="mx-auto max-w-[1440px] px-4 sm:px-8">
        <Skeleton className="h-8 w-64 bg-white/5" />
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
