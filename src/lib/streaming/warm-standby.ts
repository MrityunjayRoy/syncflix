import { probeSource } from "./health-monitor";
import { selectBestSource } from "./source-scorer";
import type { DeviceProfile, NormalizedSource } from "./types";

/**
 * Stage 2 Warm Standby:
 * Pre-validates the top-ranked alternative source so failover is near-instant.
 * Disabled on constrained networks/devices to save bandwidth and memory.
 */
export async function prepareWarmStandby(
  sources: NormalizedSource[],
  activeId: string | null,
  profile: DeviceProfile,
  onUpdate: (updated: NormalizedSource) => void,
  signal?: AbortSignal
): Promise<NormalizedSource | null> {
  if (profile.isConstrained) {
    return null;
  }

  const exclude = new Set<string>(activeId ? [activeId] : []);
  const bestAlt = selectBestSource(sources, exclude);
  if (!bestAlt || bestAlt.sourceType === "embed") {
    return null;
  }

  const now = Date.now();
  if (
    bestAlt.health.lastCheckedAt !== null &&
    now - bestAlt.health.lastCheckedAt < 30_000
  ) {
    return bestAlt;
  }

  const probed = await probeSource(bestAlt, signal);
  if (!signal?.aborted) {
    onUpdate(probed);
  }
  return probed;
}
