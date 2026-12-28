import { isSourceExpired, parsePlaylistKind } from "./source-normalizer";
import type { HealthStatus, NormalizedSource } from "./types";

const PROBE_TIMEOUT_MS = 4500;
const SLOW_LATENCY_MS = 1200;
const COOLDOWN_BASE_MS = 15_000;
const MAX_COOLDOWN_MS = 120_000;
const MAX_CONCURRENT_PROBES = 2;
const RECHECK_INTERVAL_MS = 60_000;

export async function probeSource(
  source: NormalizedSource,
  signal?: AbortSignal
): Promise<NormalizedSource> {
  const now = Date.now();
  if (isSourceExpired(source, now)) {
    return {
      ...source,
      health: { ...source.health, status: "expired", lastCheckedAt: now },
    };
  }

  // Embeds cannot be probed via fetch due to cross-origin restrictions
  if (source.sourceType === "embed") {
    return {
      ...source,
      health: {
        ...source.health,
        status: source.health.status === "unknown" ? "healthy" : source.health.status,
        lastCheckedAt: now,
      },
    };
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), PROBE_TIMEOUT_MS);
  const onAbort = () => controller.abort();
  signal?.addEventListener("abort", onAbort, { once: true });

  const start = performance.now();
  try {
    const res = await fetch(source.url, {
      method: "GET",
      signal: controller.signal,
      cache: "no-store",
    });
    const latency = Math.round(performance.now() - start);

    if (!res.ok) {
      const nextFailures = source.health.consecutiveFailures + 1;
      const status: HealthStatus =
        res.status === 401 || res.status === 403 ? "expired" : "failed";
      return {
        ...source,
        health: {
          ...source.health,
          status,
          manifestLatency: latency,
          failureCount: source.health.failureCount + 1,
          consecutiveFailures: nextFailures,
          lastCheckedAt: now,
          cooldownUntil:
            now + Math.min(MAX_COOLDOWN_MS, COOLDOWN_BASE_MS * nextFailures),
        },
      };
    }

    const text = await res.text();
    const playlistKind =
      source.sourceType === "hls" || source.url.toLowerCase().includes(".m3u8")
        ? parsePlaylistKind(text)
        : "unknown";

    const isHls =
      source.sourceType === "hls" || source.url.toLowerCase().includes(".m3u8");
    if (isHls && playlistKind === "unknown") {
      const nextFailures = source.health.consecutiveFailures + 1;
      return {
        ...source,
        health: {
          ...source.health,
          status: "degraded",
          manifestLatency: latency,
          playlistKind,
          failureCount: source.health.failureCount + 1,
          consecutiveFailures: nextFailures,
          lastCheckedAt: now,
        },
      };
    }

    const status: HealthStatus =
      latency > SLOW_LATENCY_MS ? "slow" : "healthy";

    return {
      ...source,
      health: {
        ...source.health,
        status,
        manifestLatency: latency,
        playlistKind,
        consecutiveFailures: 0,
        cooldownUntil: null,
        lastCheckedAt: now,
      },
    };
  } catch {
    const nextFailures = source.health.consecutiveFailures + 1;
    return {
      ...source,
      health: {
        ...source.health,
        status: nextFailures >= 2 ? "failed" : "degraded",
        failureCount: source.health.failureCount + 1,
        consecutiveFailures: nextFailures,
        lastCheckedAt: now,
        cooldownUntil:
          now + Math.min(MAX_COOLDOWN_MS, COOLDOWN_BASE_MS * nextFailures),
      },
    };
  } finally {
    clearTimeout(timeout);
    signal?.removeEventListener("abort", onAbort);
  }
}

/**
 * Probe a batch of alternative sources with bounded concurrency.
 */
export async function probeAlternatives(
  sources: NormalizedSource[],
  activeId: string | null,
  onUpdate: (updated: NormalizedSource) => void,
  signal?: AbortSignal
): Promise<void> {
  const now = Date.now();
  const queue = sources.filter(
    (s) =>
      s.id !== activeId &&
      s.sourceType !== "embed" &&
      !isSourceExpired(s, now) &&
      (s.health.lastCheckedAt === null ||
        now - s.health.lastCheckedAt > RECHECK_INTERVAL_MS)
  );

  let cursor = 0;
  async function worker() {
    while (cursor < queue.length && !signal?.aborted) {
      const idx = cursor++;
      const target = queue[idx];
      if (!target) continue;
      const updated = await probeSource(target, signal);
      if (!signal?.aborted) {
        onUpdate(updated);
      }
    }
  }

  const workers = Array.from(
    { length: Math.min(MAX_CONCURRENT_PROBES, queue.length) },
    () => worker()
  );
  await Promise.all(workers);
}

export function recordPlaybackSuccess(
  source: NormalizedSource,
  startupTimeMs?: number
): NormalizedSource {
  const now = Date.now();
  return {
    ...source,
    health: {
      ...source.health,
      status:
        source.health.manifestLatency !== null &&
        source.health.manifestLatency > SLOW_LATENCY_MS
          ? "slow"
          : "healthy",
      startupTime: startupTimeMs ?? source.health.startupTime,
      successCount: source.health.successCount + 1,
      consecutiveFailures: 0,
      cooldownUntil: null,
      lastCheckedAt: now,
    },
  };
}

export function recordPlaybackFailure(
  source: NormalizedSource,
  expired = false
): NormalizedSource {
  const now = Date.now();
  const nextFailures = source.health.consecutiveFailures + 1;
  return {
    ...source,
    health: {
      ...source.health,
      status: expired ? "expired" : nextFailures >= 2 ? "failed" : "degraded",
      failureCount: source.health.failureCount + 1,
      consecutiveFailures: nextFailures,
      cooldownUntil: expired
        ? null
        : now + Math.min(MAX_COOLDOWN_MS, COOLDOWN_BASE_MS * nextFailures),
      lastCheckedAt: now,
    },
  };
}

export function recordRebuffer(
  source: NormalizedSource,
  durationMs: number
): NormalizedSource {
  const nextCount = source.health.rebufferCount + 1;
  return {
    ...source,
    health: {
      ...source.health,
      rebufferCount: nextCount,
      rebufferDurationMs: source.health.rebufferDurationMs + durationMs,
      status: nextCount >= 3 ? "degraded" : source.health.status,
    },
  };
}

export function recordSegmentSpeed(
  source: NormalizedSource,
  speedMbps: number
): NormalizedSource {
  const prev = source.health.averageSegmentSpeed;
  const avg = prev === null ? speedMbps : prev * 0.7 + speedMbps * 0.3;
  return {
    ...source,
    health: {
      ...source.health,
      averageSegmentSpeed: Number(avg.toFixed(2)),
    },
  };
}
