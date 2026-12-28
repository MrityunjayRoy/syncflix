export type MediaType = "movie" | "tv";

export interface Genre {
  id: number;
  name: string;
}

export interface MediaItem {
  id: number;
  media_type?: MediaType;
  title?: string;
  name?: string;
  original_title?: string;
  original_name?: string;
  overview: string;
  poster_path: string | null;
  backdrop_path: string | null;
  release_date?: string;
  first_air_date?: string;
  vote_average: number;
  vote_count: number;
  popularity: number;
  genre_ids?: number[];
  genres?: Genre[];
  adult?: boolean;
  original_language?: string;
}

export interface CastMember {
  id: number;
  name: string;
  character: string;
  profile_path: string | null;
  order: number;
}

export interface VideoItem {
  id: string;
  key: string;
  name: string;
  site: string;
  type: string;
  official: boolean;
}

export interface MovieDetail extends MediaItem {
  runtime: number | null;
  tagline: string;
  status: string;
  budget: number;
  revenue: number;
  imdb_id: string | null;
  genres: Genre[];
  credits?: {
    cast: CastMember[];
  };
  videos?: {
    results: VideoItem[];
  };
  recommendations?: {
    results: MediaItem[];
  };
  similar?: {
    results: MediaItem[];
  };
}

export interface SeasonSummary {
  id: number;
  name: string;
  overview: string;
  poster_path: string | null;
  season_number: number;
  episode_count: number;
  air_date: string | null;
}

export interface Episode {
  id: number;
  name: string;
  overview: string;
  episode_number: number;
  season_number: number;
  still_path: string | null;
  air_date: string | null;
  runtime: number | null;
  vote_average: number;
}

export interface SeasonDetail {
  id: number;
  name: string;
  overview: string;
  season_number: number;
  episodes: Episode[];
}

export interface TvDetail extends MediaItem {
  number_of_seasons: number;
  number_of_episodes: number;
  episode_run_time: number[];
  tagline: string;
  status: string;
  seasons: SeasonSummary[];
  genres: Genre[];
  credits?: {
    cast: CastMember[];
  };
  videos?: {
    results: VideoItem[];
  };
  recommendations?: {
    results: MediaItem[];
  };
  similar?: {
    results: MediaItem[];
  };
}

// ==========================================
// OMSS (CinePro Core) Types
// ==========================================

export type SourceType =
  | "hls"
  | "dash"
  | "http"
  | "mp4"
  | "mkv"
  | "webm"
  | "embed";

export type SubtitleFormat = "vtt" | "srt" | "ass" | "ssa" | "ttml";

export interface AudioTrack {
  language: string;
  label: string;
}

export interface Provider {
  id: string;
  name: string;
}

export interface Source {
  url: string;
  type: SourceType;
  quality: string;
  audioTracks: AudioTrack[];
  provider: Provider;
}

export interface Subtitle {
  url: string;
  label: string;
  format: SubtitleFormat;
}

export interface Diagnostic {
  code: string;
  message: string;
  field: string;
  severity: "info" | "warning" | "error";
}

export interface SourceResponse {
  responseId: string;
  expiresAt: string;
  sources: Source[];
  subtitles: Subtitle[];
  diagnostics: Diagnostic[];
}

export interface HealthResponse {
  name: string;
  version: string;
  status: "operational" | "degraded" | "maintenance" | "offline";
  endpoints: {
    movie: string;
    tv: string;
    proxy: string;
    refresh: string;
  };
  spec: "omss";
  note?: string;
}

export interface WatchlistItem {
  id: number;
  mediaType: MediaType;
  title: string;
  posterPath: string | null;
  backdropPath: string | null;
  voteAverage: number;
  year: string;
  addedAt: number;
}

export interface WatchHistoryItem {
  id: number;
  mediaType: MediaType;
  title: string;
  posterPath: string | null;
  backdropPath: string | null;
  season?: number;
  episode?: number;
  progress: number; // seconds
  duration: number; // seconds
  updatedAt: number;
}

export interface PlayerSettings {
  volume: number; // 0..1
  muted: boolean;
  playbackRate: number;
  loop: boolean;
  subSize: "sm" | "md" | "lg";
  subBg: "shadow" | "box" | "opaque";
}
