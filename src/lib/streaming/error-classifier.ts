import Hls from "hls.js";
import type { ErrorData } from "hls.js";
import type { ErrorCategory } from "./types";

export type RecoveryAction = "retry" | "recover_media" | "refresh" | "failover";

export interface ClassifiedError {
  category: ErrorCategory;
  action: RecoveryAction;
  message: string;
}

export function classifyHlsError(data: ErrorData): ClassifiedError {
  const status = data.response?.code;

  if (status === 401 || status === 403) {
    return {
      category: "auth",
      action: "refresh",
      message: `Authorization failed (HTTP ${status})`,
    };
  }
  if (status === 404 || status === 410) {
    return {
      category: "not_found",
      action: "failover",
      message: `Stream resource not found (HTTP ${status})`,
    };
  }
  if (status !== undefined && status >= 500) {
    return {
      category: "server",
      action: "failover",
      message: `Upstream server error (HTTP ${status})`,
    };
  }

  if (data.type === Hls.ErrorTypes.MEDIA_ERROR) {
    return {
      category: "media",
      action: "recover_media",
      message: `Media decoding error (${data.details})`,
    };
  }

  if (data.type === Hls.ErrorTypes.NETWORK_ERROR) {
    if (
      data.details === Hls.ErrorDetails.MANIFEST_LOAD_TIMEOUT ||
      data.details === Hls.ErrorDetails.FRAG_LOAD_TIMEOUT ||
      data.details === Hls.ErrorDetails.LEVEL_LOAD_TIMEOUT
    ) {
      return {
        category: "timeout",
        action: "retry",
        message: `Network timeout (${data.details})`,
      };
    }

    if (
      data.details === Hls.ErrorDetails.MANIFEST_PARSING_ERROR ||
      data.details === Hls.ErrorDetails.MANIFEST_INCOMPATIBLE_CODECS_ERROR
    ) {
      return {
        category: "manifest",
        action: "failover",
        message: `Manifest error (${data.details})`,
      };
    }

    return {
      category: "network",
      action: "retry",
      message: `Network error (${data.details})`,
    };
  }

  return {
    category: "unknown",
    action: "failover",
    message: `Playback error (${data.details})`,
  };
}
