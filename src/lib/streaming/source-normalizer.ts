import type { Source } from "@/lib/types";
import type { NormalizedSource, PlaylistKind } from "./types";

const ALLOWED_PROTOCOLS = new Set(["http:", "https:"]);

export function isValidStreamUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl);
    return ALLOWED_PROTOCOLS.has(parsed.protocol);
  } catch {
    return false;
  }
}

export function parsePlaylistKind(manifestText: string): PlaylistKind {
  if (!manifestText || !manifestText.includes("#EXTM3U")) {
    return "unknown";
  }
  if (manifestText.includes("#EXT-X-STREAM-INF")) {
    return "master";
  }
  if (manifestText.includes("#EXTINF")) {
    return "media";
  }
  return "unknown";
}

export function isSourceExpired(source: NormalizedSource, now = Date.now()): boolean {
  if (source.health.status === "expired") return true;
  if (source.expiresAt !== null && now >= source.expiresAt) return true;
  return false;
}

export function normalizeSources(
  sources: Source[],
  expiresAtIso?: string
): NormalizedSource[] {
  const parsedExpiresAt = expiresAtIso ? Date.parse(expiresAtIso) : NaN;
  const expiresAt = Number.isFinite(parsedExpiresAt) ? parsedExpiresAt : null;

  const perProviderIndex = new Map<string, number>();

  return sources
    .filter((src) => isValidStreamUrl(src.url))
    .map((src) => {
      const providerId = src.provider?.id || "unknown";
      const providerName = src.provider?.name || providerId;
      const idx = (perProviderIndex.get(providerId) ?? 0) + 1;
      perProviderIndex.set(providerId, idx);

      const serverId = `${providerId}-s${idx}`;
      const qualitySuffix = src.quality ? ` (${src.quality})` : "";
      const serverName = `Server ${idx}${qualitySuffix}`;
      const isEmbed = src.type === "embed";

      return {
        id: `${serverId}:${src.url}`,
        providerId,
        providerName,
        serverId,
        serverName,
        sourceType: src.type,
        url: src.url,
        headers: {},
        expiresAt,
        requiresResolution: isEmbed,
        supportedPlayback: true,
        health: {
          status: "unknown",
          manifestLatency: null,
          averageSegmentSpeed: null,
          startupTime: null,
          failureCount: 0,
          consecutiveFailures: 0,
          rebufferCount: 0,
          rebufferDurationMs: 0,
          successCount: 0,
          lastCheckedAt: null,
          cooldownUntil: null,
          playlistKind: "unknown",
        },
        raw: src,
      };
    });
}
