import type {
  NormalizedSource,
  PlaybackAnalyticsSnapshot,
  ProviderPerformanceStats,
} from "./types";

export class PlaybackAnalytics {
  private sessionStartedAt = Date.now();
  private manifestLoadedMs: number | null = null;
  private timeToFirstFrameMs: number | null = null;
  private totalRebufferCount = 0;
  private totalRebufferDurationMs = 0;
  private qualityChanges = 0;
  private manualSwitches = 0;
  private automaticSwitches = 0;
  private lastSwitchDurationMs: number | null = null;
  private failoverAttempts = 0;
  private failoverSuccesses = 0;
  private providerStats = new Map<string, ProviderPerformanceStats>();

  private getOrCreateProvider(
    providerId: string,
    providerName: string
  ): ProviderPerformanceStats {
    const existing = this.providerStats.get(providerId);
    if (existing) return existing;
    const created: ProviderPerformanceStats = {
      providerId,
      providerName,
      attempts: 0,
      successes: 0,
      failures: 0,
      avgManifestLatencyMs: null,
      avgStartupTimeMs: null,
      avgSegmentSpeedMbps: null,
      rebufferCount: 0,
    };
    this.providerStats.set(providerId, created);
    return created;
  }

  recordAttempt(source: NormalizedSource): void {
    const p = this.getOrCreateProvider(source.providerId, source.providerName);
    p.attempts += 1;
  }

  recordManifestLoaded(ms: number, source: NormalizedSource): void {
    if (this.manifestLoadedMs === null) {
      this.manifestLoadedMs = ms;
    }
    const p = this.getOrCreateProvider(source.providerId, source.providerName);
    p.avgManifestLatencyMs =
      p.avgManifestLatencyMs === null
        ? ms
        : Math.round(p.avgManifestLatencyMs * 0.7 + ms * 0.3);
  }

  recordFirstFrame(ms: number, source: NormalizedSource): void {
    if (this.timeToFirstFrameMs === null) {
      this.timeToFirstFrameMs = ms;
    }
    const p = this.getOrCreateProvider(source.providerId, source.providerName);
    p.successes += 1;
    p.avgStartupTimeMs =
      p.avgStartupTimeMs === null
        ? ms
        : Math.round(p.avgStartupTimeMs * 0.7 + ms * 0.3);
  }

  recordFailure(source: NormalizedSource): void {
    const p = this.getOrCreateProvider(source.providerId, source.providerName);
    p.failures += 1;
  }

  recordRebuffer(durationMs: number, source: NormalizedSource): void {
    this.totalRebufferCount += 1;
    this.totalRebufferDurationMs += durationMs;
    const p = this.getOrCreateProvider(source.providerId, source.providerName);
    p.rebufferCount += 1;
  }

  recordSegmentSpeed(mbps: number, source: NormalizedSource): void {
    const p = this.getOrCreateProvider(source.providerId, source.providerName);
    p.avgSegmentSpeedMbps =
      p.avgSegmentSpeedMbps === null
        ? Number(mbps.toFixed(2))
        : Number((p.avgSegmentSpeedMbps * 0.7 + mbps * 0.3).toFixed(2));
  }

  recordQualityChange(): void {
    this.qualityChanges += 1;
  }

  recordSwitch(mode: "manual" | "automatic", durationMs: number): void {
    if (mode === "manual") {
      this.manualSwitches += 1;
    } else {
      this.automaticSwitches += 1;
    }
    this.lastSwitchDurationMs = Math.round(durationMs);
  }

  recordFailover(success: boolean): void {
    this.failoverAttempts += 1;
    if (success) {
      this.failoverSuccesses += 1;
    }
  }

  getSnapshot(): PlaybackAnalyticsSnapshot {
    return {
      sessionStartedAt: this.sessionStartedAt,
      manifestLoadedMs: this.manifestLoadedMs,
      timeToFirstFrameMs: this.timeToFirstFrameMs,
      totalRebufferCount: this.totalRebufferCount,
      totalRebufferDurationMs: this.totalRebufferDurationMs,
      qualityChanges: this.qualityChanges,
      manualSwitches: this.manualSwitches,
      automaticSwitches: this.automaticSwitches,
      lastSwitchDurationMs: this.lastSwitchDurationMs,
      failoverAttempts: this.failoverAttempts,
      failoverSuccesses: this.failoverSuccesses,
      providers: Array.from(this.providerStats.values()),
    };
  }
}
