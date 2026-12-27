import type {
  Genre,
  MediaItem,
  MediaType,
  MovieDetail,
  SeasonDetail,
  TvDetail,
} from "./types";

const TMDB_BASE = "https://api.themoviedb.org/3";
const TMDB_IMAGE_BASE = "https://image.tmdb.org/t/p";

export function tmdbPoster(
  path: string | null | undefined,
  size: "w342" | "w500" | "w780" | "original" = "w500"
): string | null {
  if (!path) return null;
  return `${TMDB_IMAGE_BASE}/${size}${path}`;
}

export function tmdbBackdrop(
  path: string | null | undefined,
  size: "w780" | "w1280" | "original" = "w1280"
): string | null {
  if (!path) return null;
  return `${TMDB_IMAGE_BASE}/${size}${path}`;
}

export function tmdbProfile(
  path: string | null | undefined,
  size: "w185" | "h632" | "original" = "w185"
): string | null {
  if (!path) return null;
  return `${TMDB_IMAGE_BASE}/${size}${path}`;
}

export function getMediaTitle(item: MediaItem): string {
  return item.title || item.name || item.original_title || item.original_name || "Untitled";
}

export function getMediaYear(item: MediaItem): string {
  const date = item.release_date || item.first_air_date;
  if (!date) return "";
  return date.slice(0, 4);
}

export function getMediaType(item: MediaItem, fallback: MediaType = "movie"): MediaType {
  if (item.media_type === "movie" || item.media_type === "tv") {
    return item.media_type;
  }
  if (item.first_air_date && !item.release_date) return "tv";
  if (item.name && !item.title) return "tv";
  return fallback;
}

async function tmdbFetch<T>(
  endpoint: string,
  params: Record<string, string | number | undefined> = {}
): Promise<T> {
  const apiKey = process.env.TMDB_API_KEY;
  if (!apiKey) {
    throw new Error("TMDB_API_KEY is not configured in environment");
  }

  const url = new URL(`${TMDB_BASE}${endpoint}`);
  url.searchParams.set("api_key", apiKey);
  url.searchParams.set("language", "en-US");
  for (const [key, val] of Object.entries(params)) {
    if (val !== undefined && val !== "") {
      url.searchParams.set(key, String(val));
    }
  }

  const res = await fetch(url.toString(), {
    next: { revalidate: 3600 },
  });

  if (!res.ok) {
    throw new Error(`TMDB request failed (${res.status}): ${endpoint}`);
  }

  return res.json();
}

export interface PagedResponse<T> {
  page: number;
  results: T[];
  total_pages: number;
  total_results: number;
}

export async function getMediaLogo(
  type: MediaType,
  id: number
): Promise<string | null> {
  try {
    const data = await tmdbFetch<{
      logos?: Array<{ file_path: string; iso_639_1: string | null }>;
    }>(`/${type}/${id}/images`, {
      include_image_language: "en,null",
    });
    const logos = data.logos ?? [];
    const preferred =
      logos.find((l) => l.iso_639_1 === "en") ?? logos[0] ?? null;
    return preferred ? `https://image.tmdb.org/t/p/w500${preferred.file_path}` : null;
  } catch {
    return null;
  }
}

export async function getTrending(
  mediaType: "all" | "movie" | "tv" = "all",
  timeWindow: "day" | "week" = "week"
): Promise<MediaItem[]> {
  const data = await tmdbFetch<PagedResponse<MediaItem>>(
    `/trending/${mediaType}/${timeWindow}`
  );
  return data.results.filter((item) => item.media_type !== ("person" as MediaType));
}

export async function getPopular(
  mediaType: MediaType,
  page = 1
): Promise<PagedResponse<MediaItem>> {
  return tmdbFetch<PagedResponse<MediaItem>>(`/${mediaType}/popular`, { page });
}

export async function getTopRated(
  mediaType: MediaType,
  page = 1
): Promise<PagedResponse<MediaItem>> {
  return tmdbFetch<PagedResponse<MediaItem>>(`/${mediaType}/top_rated`, { page });
}

export async function getNowPlayingMovies(page = 1): Promise<MediaItem[]> {
  const data = await tmdbFetch<PagedResponse<MediaItem>>("/movie/now_playing", {
    page,
  });
  return data.results;
}

export async function getOnTheAirTv(page = 1): Promise<MediaItem[]> {
  const data = await tmdbFetch<PagedResponse<MediaItem>>("/tv/on_the_air", {
    page,
  });
  return data.results;
}

export async function getGenres(mediaType: MediaType): Promise<Genre[]> {
  const data = await tmdbFetch<{ genres: Genre[] }>(
    `/genre/${mediaType}/list`
  );
  return data.genres;
}

export async function discoverMedia(
  mediaType: MediaType,
  options: {
    page?: number;
    genreId?: string | number;
    sortBy?: string;
    year?: string | number;
    dateGte?: string;
    dateLte?: string;
    minRating?: number;
    minVotes?: number;
    language?: string;
    runtimeGte?: number;
    runtimeLte?: number;
  } = {}
): Promise<PagedResponse<MediaItem>> {
  const dateKeyPrefix =
    mediaType === "movie" ? "primary_release_date" : "first_air_date";
  return tmdbFetch<PagedResponse<MediaItem>>(`/discover/${mediaType}`, {
    page: options.page ?? 1,
    with_genres: options.genreId,
    sort_by: options.sortBy ?? "popularity.desc",
    ...(mediaType === "movie"
      ? { primary_release_year: options.year }
      : { first_air_date_year: options.year }),
    ...(options.dateGte ? { [`${dateKeyPrefix}.gte`]: options.dateGte } : {}),
    ...(options.dateLte ? { [`${dateKeyPrefix}.lte`]: options.dateLte } : {}),
    ...(options.minRating ? { "vote_average.gte": options.minRating } : {}),
    ...(options.language ? { with_original_language: options.language } : {}),
    ...(options.runtimeGte ? { "with_runtime.gte": options.runtimeGte } : {}),
    ...(options.runtimeLte ? { "with_runtime.lte": options.runtimeLte } : {}),
    "vote_count.gte": options.minVotes ?? 40,
  });
}

export async function searchMulti(
  query: string,
  page = 1
): Promise<PagedResponse<MediaItem>> {
  const data = await tmdbFetch<PagedResponse<MediaItem>>("/search/multi", {
    query,
    page,
    include_adult: "false",
  });
  return {
    ...data,
    results: data.results.filter(
      (item) => item.media_type === "movie" || item.media_type === "tv"
    ),
  };
}

export async function getMovieDetail(id: string | number): Promise<MovieDetail> {
  return tmdbFetch<MovieDetail>(`/movie/${id}`, {
    append_to_response: "credits,videos,recommendations,similar",
  });
}

export async function getTvDetail(id: string | number): Promise<TvDetail> {
  return tmdbFetch<TvDetail>(`/tv/${id}`, {
    append_to_response: "credits,videos,recommendations,similar",
  });
}

export async function getTvSeason(
  tvId: string | number,
  seasonNumber: number
): Promise<SeasonDetail> {
  return tmdbFetch<SeasonDetail>(`/tv/${tvId}/season/${seasonNumber}`);
}
