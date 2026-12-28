import Hls from "hls.js";
import type { HlsConfig } from "hls.js";
import type { DeviceProfile } from "./types";

interface NetworkInformationLike {
  effectiveType?: "slow-2g" | "2g" | "3g" | "4g";
  downlink?: number;
  saveData?: boolean;
}

export function getDeviceProfile(): DeviceProfile {
  if (typeof window === "undefined") {
    return {
      isMobile: false,
      deviceMemoryGb: null,
      effectiveType: "unknown",
      downlinkMbps: null,
      saveData: false,
      supportsMse: false,
      supportsNativeHls: false,
      isConstrained: false,
    };
  }

  const ua = navigator.userAgent || "";
  const isMobile = /Android|iPhone|iPad|iPod|Mobile/i.test(ua);
  const nav = navigator as Navigator & {
    deviceMemory?: number;
    connection?: NetworkInformationLike;
  };
  const deviceMemoryGb =
    typeof nav.deviceMemory === "number" ? nav.deviceMemory : null;
  const conn = nav.connection;
  const effectiveType = conn?.effectiveType ?? "unknown";
  const downlinkMbps =
    typeof conn?.downlink === "number" ? conn.downlink : null;
  const saveData = Boolean(conn?.saveData);

  const supportsMse = Hls.isSupported();
  const testVideo = document.createElement("video");
  const supportsNativeHls = Boolean(
    testVideo.canPlayType("application/vnd.apple.mpegurl")
  );

  const isConstrained =
    saveData ||
    effectiveType === "slow-2g" ||
    effectiveType === "2g" ||
    (deviceMemoryGb !== null && deviceMemoryGb <= 2) ||
    (downlinkMbps !== null && downlinkMbps < 1.5);

  return {
    isMobile,
    deviceMemoryGb,
    effectiveType,
    downlinkMbps,
    saveData,
    supportsMse,
    supportsNativeHls,
    isConstrained,
  };
}

/**
 * Build a tuned HLS.js configuration adapted to device memory, mobile/desktop,
 * and network conditions.
 */
export function buildHlsConfig(profile: DeviceProfile): Partial<HlsConfig> {
  const isLowMem =
    profile.deviceMemoryGb !== null && profile.deviceMemoryGb <= 2;

  return {
    enableWorker: true,
    lowLatencyMode: false,
    capLevelToPlayerSize: true,
    startLevel: -1, // Auto ABR
    maxBufferLength: profile.isConstrained ? 15 : profile.isMobile ? 25 : 30,
    maxMaxBufferLength: profile.isConstrained
      ? 30
      : isLowMem
        ? 45
        : 60,
    backBufferLength: isLowMem || profile.isMobile ? 15 : 30,
    manifestLoadingTimeOut: profile.isConstrained ? 15000 : 10000,
    manifestLoadingMaxRetry: 2,
    fragLoadingTimeOut: profile.isConstrained ? 20000 : 15000,
    fragLoadingMaxRetry: 3,
    abrEwmaDefaultEstimate:
      profile.downlinkMbps !== null
        ? Math.max(250_000, profile.downlinkMbps * 1_000_000 * 0.7)
        : 1_000_000,
  };
}
