import type { Source, SourceType } from "@/lib/types";

export type HealthStatus =
  | "unknown"
  | "healthy"
  | "slow"
  | "degraded"
  | "failed"
  | "expired";

export type PlaylistKind = "master" | "media" | "unknown";

export type ErrorCategory =
  | "auth"
  | "expired"
  | "network"
  | "not_found"
  | "server"
  | "manifest"
  | "media"
  | "timeout"
  | "unknown";

export interface SourceHealth {
  status: HealthStatus;
  manifestLatency: number | null; // ms
  averageSegmentSpeed: number | null; // Mbps
  startupTime: number | null; // ms
  failureCount: number;
  consecutiveFailures: number;
  rebufferCount: number;
  rebufferDurationMs: number;
  successCount: number;
  lastCheckedAt: number | null;
  cooldownUntil: number | null;
  playlistKind: PlaylistKind;
}

export interface NormalizedSource {
  id: string;
  providerId: string;
  providerName: string;
  serverId: string;
  serverName: string;
  sourceType: SourceType;
  url: string;
  headers: Record<string, string>;
  expiresAt: number | null; // epoch ms
  requiresResolution: boolean;
  supportedPlayback: boolean;
  health: SourceHealth;
  raw: Source;
}

export interface DeviceProfile {
  isMobile: boolean;
  deviceMemoryGb: number | null;
  effectiveType: "slow-2g" | "2g" | "3g" | "4g" | "unknown";
  downlinkMbps: number | null;
  saveData: boolean;
  supportsMse: boolean;
  supportsNativeHls: boolean;
  isConstrained: boolean;
}

export interface QualityLevel {
  index: number;
  height: number;
  width: number;
  bitrate: number;
  label: string;
}

export interface AudioTrackOption {
  id: number;
  name: string;
  lang: string;
}

export interface ProviderPerformanceStats {
  providerId: string;
  providerName: string;
  attempts: number;
  successes: number;
  failures: number;
  avgManifestLatencyMs: number | null;
  avgStartupTimeMs: number | null;
  avgSegmentSpeedMbps: number | null;
  rebufferCount: number;
}

export interface PlaybackAnalyticsSnapshot {
  sessionStartedAt: number;
  manifestLoadedMs: number | null;
  timeToFirstFrameMs: number | null;
  totalRebufferCount: number;
  totalRebufferDurationMs: number;
  qualityChanges: number;
  manualSwitches: number;
  automaticSwitches: number;
  lastSwitchDurationMs: number | null;
  failoverAttempts: number;
  failoverSuccesses: number;
  providers: ProviderPerformanceStats[];
}
