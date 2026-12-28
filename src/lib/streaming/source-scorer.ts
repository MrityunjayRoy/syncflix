import { isSourceExpired } from "./source-normalizer";
import type { NormalizedSource } from "./types";

export interface ScoringWeights {
  latency: number;
  segmentSpeed: number;
  startup: number;
  reliability: number;
  stability: number;
}

export const DEFAULT_SCORING_WEIGHTS: ScoringWeights = {
  latency: 0.15,
  segmentSpeed: 0.25,
  startup: 0.15,
  reliability: 0.25,
  stability: 0.2,
};

function clamp01(value: number): number {
  return Math.max(0, Math.min(1, value));
}

/**
 * Compute a 0..100 score for a normalized source based on manifest latency,
 * segment throughput, startup time, historical reliability, and stability.
 */
export function scoreSource(
  source: NormalizedSource,
  weights: ScoringWeights = DEFAULT_SCORING_WEIGHTS,
  now = Date.now()
): number {
  if (!source.supportedPlayback || isSourceExpired(source, now)) {
    return -1;
  }
  if (source.health.status === "failed") {
    return 0;
  }
  if (source.health.cooldownUntil !== null && now < source.health.cooldownUntil) {
    return 1;
  }

  const h = source.health;

  // Prefer native HLS/direct streams over iframe embeds
  const typeBonus = source.sourceType === "embed" ? -15 : 0;

  // Latency: 0ms -> 1.0, >=3000ms -> 0.0 (unknown -> 0.6)
  const latencyScore =
    h.manifestLatency !== null
      ? clamp01(1 - h.manifestLatency / 3000)
      : 0.6;

  // Segment speed: >=10 Mbps -> 1.0, 0 Mbps -> 0.0 (unknown -> 0.55)
  const segmentSpeedScore =
    h.averageSegmentSpeed !== null
      ? clamp01(h.averageSegmentSpeed / 10)
      : 0.55;

  // Startup time: 0ms -> 1.0, >=5000ms -> 0.0 (unknown -> 0.6)
  const startupScore =
    h.startupTime !== null ? clamp01(1 - h.startupTime / 5000) : 0.6;

  // Reliability: success / total, penalized by consecutive failures
  const totalAttempts = h.successCount + h.failureCount;
  const baseReliability =
    totalAttempts > 0 ? h.successCount / totalAttempts : 0.7;
  const consecutivePenalty = Math.min(0.6, h.consecutiveFailures * 0.2);
  const reliabilityScore = clamp01(baseReliability - consecutivePenalty);

  // Stability: penalized by rebuffer count
  const stabilityScore = clamp01(1 - h.rebufferCount * 0.15);

  const weighted =
    latencyScore * weights.latency +
    segmentSpeedScore * weights.segmentSpeed +
    startupScore * weights.startup +
    reliabilityScore * weights.reliability +
    stabilityScore * weights.stability;

  return Math.max(0, Math.round(weighted * 100 + typeBonus));
}

export function rankSources(
  sources: NormalizedSource[],
  weights: ScoringWeights = DEFAULT_SCORING_WEIGHTS,
  now = Date.now()
): NormalizedSource[] {
  return [...sources].sort(
    (a, b) => scoreSource(b, weights, now) - scoreSource(a, weights, now)
  );
}

export function selectBestSource(
  sources: NormalizedSource[],
  excludeIds: Set<string> = new Set(),
  weights: ScoringWeights = DEFAULT_SCORING_WEIGHTS
): NormalizedSource | null {
  const now = Date.now();
  const candidates = rankSources(sources, weights, now).filter(
    (s) =>
      !excludeIds.has(s.id) &&
      !isSourceExpired(s, now) &&
      s.health.status !== "failed" &&
      (s.health.cooldownUntil === null || now >= s.health.cooldownUntil)
  );
  return candidates[0] ?? null;
}
