const DEFAULT_ACCENT = "#f2c66d";

export interface RgbColor {
  r: number;
  g: number;
  b: number;
}

export interface M3PaletteTokens {
  primary: string;
  onPrimary: string;
  primaryContainer: string;
  onPrimaryContainer: string;
  secondary: string;
  onSecondary: string;
  secondaryContainer: string;
  onSecondaryContainer: string;
  tertiary: string;
  onTertiary: string;
  tertiaryContainer: string;
  onTertiaryContainer: string;
  error: string;
  onError: string;
  errorContainer: string;
  onErrorContainer: string;
  background?: string;
  onBackground?: string;
  surface: string;
  surfaceDim: string;
  surfaceBright: string;
  surfaceContainerLowest: string;
  surfaceContainerLow: string;
  surfaceContainer: string;
  surfaceContainerHigh: string;
  surfaceContainerHighest: string;
  surfaceVariant?: string;
  onSurface: string;
  onSurfaceVariant: string;
  outline: string;
  outlineVariant: string;
  inverseSurface: string;
  inverseOnSurface: string;
  inversePrimary: string;
  scrim?: string;
  shadow?: string;
  surfaceTint?: string;
}

export interface ContrastFailure {
  pair: string;
  ratio: number;
  required: number;
}

export interface ContrastVerificationResult {
  passed: boolean;
  failures: ContrastFailure[];
}

function clampChannel(value: number): number {
  return Math.min(255, Math.max(0, Math.round(value)));
}

/**
 * Parses a 3-digit or 6-digit hex color string into RGB channels (0-255).
 */
export function hexToRgb(hex: string): RgbColor {
  const cleaned = hex.trim().replace(/^#/, "");
  const normalized =
    cleaned.length === 3
      ? cleaned
          .split("")
          .map((ch) => ch + ch)
          .join("")
      : cleaned;

  if (!/^[0-9a-fA-F]{6}$/.test(normalized)) {
    throw new Error(`Invalid hex color: "${hex}"`);
  }

  return {
    r: Number.parseInt(normalized.slice(0, 2), 16),
    g: Number.parseInt(normalized.slice(2, 4), 16),
    b: Number.parseInt(normalized.slice(4, 6), 16),
  };
}

/**
 * Formats RGB channels (0-255) into a lowercase 6-digit hex string.
 */
export function rgbToHex(r: number, g: number, b: number): string {
  const toHex = (n: number) => clampChannel(n).toString(16).padStart(2, "0");
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

function linearizeChannel(channel: number): number {
  const srgb = channel / 255;
  return srgb <= 0.04045 ? srgb / 12.92 : Math.pow((srgb + 0.055) / 1.055, 2.4);
}

/**
 * Computes WCAG 2.1 relative luminance in the range [0, 1].
 */
export function relativeLuminance(hex: string): number {
  const { r, g, b } = hexToRgb(hex);
  return (
    0.2126 * linearizeChannel(r) +
    0.7152 * linearizeChannel(g) +
    0.0722 * linearizeChannel(b)
  );
}

/**
 * Computes the WCAG 2.1 contrast ratio between two hex colors (1 to 21).
 */
export function contrastRatio(hexA: string, hexB: string): number {
  const lumA = relativeLuminance(hexA);
  const lumB = relativeLuminance(hexB);
  const lighter = Math.max(lumA, lumB);
  const darker = Math.min(lumA, lumB);
  return (lighter + 0.05) / (darker + 0.05);
}

/**
 * Alpha-composites an overlay hex color at a given opacity [0, 1] over a base hex color.
 */
export function mixColors(
  baseHex: string,
  overlayHex: string,
  opacity: number
): string {
  const alpha = Math.min(1, Math.max(0, opacity));
  const base = hexToRgb(baseHex);
  const overlay = hexToRgb(overlayHex);
  return rgbToHex(
    base.r * (1 - alpha) + overlay.r * alpha,
    base.g * (1 - alpha) + overlay.g * alpha,
    base.b * (1 - alpha) + overlay.b * alpha
  );
}

/**
 * Verifies WCAG 2.1 AA contrast compliance across Material Design 3 palette roles.
 * Normal text roles require >= 4.5:1; UI boundary/large roles require >= 3.0:1.
 */
export function verifyPaletteContrast(
  tokens: M3PaletteTokens
): ContrastVerificationResult {
  const failures: ContrastFailure[] = [];

  const check = (pair: string, fg: string, bg: string, required: number) => {
    const ratio = contrastRatio(fg, bg);
    if (ratio < required) {
      failures.push({
        pair,
        ratio: Math.round(ratio * 100) / 100,
        required,
      });
    }
  };

  // Core role foreground/container pairs (>= 4.5:1)
  check("onPrimary / primary", tokens.onPrimary, tokens.primary, 4.5);
  check(
    "onPrimaryContainer / primaryContainer",
    tokens.onPrimaryContainer,
    tokens.primaryContainer,
    4.5
  );
  check("onSecondary / secondary", tokens.onSecondary, tokens.secondary, 4.5);
  check(
    "onSecondaryContainer / secondaryContainer",
    tokens.onSecondaryContainer,
    tokens.secondaryContainer,
    4.5
  );
  check("onTertiary / tertiary", tokens.onTertiary, tokens.tertiary, 4.5);
  check(
    "onTertiaryContainer / tertiaryContainer",
    tokens.onTertiaryContainer,
    tokens.tertiaryContainer,
    4.5
  );
  check("onError / error", tokens.onError, tokens.error, 4.5);
  check(
    "onErrorContainer / errorContainer",
    tokens.onErrorContainer,
    tokens.errorContainer,
    4.5
  );
  check(
    "primary / secondaryContainer",
    tokens.primary,
    tokens.secondaryContainer,
    4.5
  );
  check(
    "inverseOnSurface / inverseSurface",
    tokens.inverseOnSurface,
    tokens.inverseSurface,
    4.5
  );

  // Surface hierarchy text & primary interactive accent checks (>= 4.5:1)
  const surfaces: Array<[string, string]> = [
    ["surface", tokens.surface],
    ["surfaceDim", tokens.surfaceDim],
    ["surfaceBright", tokens.surfaceBright],
    ["surfaceContainerLowest", tokens.surfaceContainerLowest],
    ["surfaceContainerLow", tokens.surfaceContainerLow],
    ["surfaceContainer", tokens.surfaceContainer],
    ["surfaceContainerHigh", tokens.surfaceContainerHigh],
    ["surfaceContainerHighest", tokens.surfaceContainerHighest],
  ];

  if (tokens.background && tokens.onBackground) {
    check("onBackground / background", tokens.onBackground, tokens.background, 4.5);
  }

  for (const [surfaceName, surfaceHex] of surfaces) {
    check(`onSurface / ${surfaceName}`, tokens.onSurface, surfaceHex, 4.5);
    check(
      `onSurfaceVariant / ${surfaceName}`,
      tokens.onSurfaceVariant,
      surfaceHex,
      4.5
    );
    check(`primary / ${surfaceName}`, tokens.primary, surfaceHex, 4.5);
  }

  // UI boundary & inverse accent checks (>= 3.0:1)
  const containerSurfaces: Array<[string, string]> = [
    ["surface", tokens.surface],
    ["surfaceContainerLowest", tokens.surfaceContainerLowest],
    ["surfaceContainerLow", tokens.surfaceContainerLow],
    ["surfaceContainer", tokens.surfaceContainer],
    ["surfaceContainerHigh", tokens.surfaceContainerHigh],
    ["surfaceContainerHighest", tokens.surfaceContainerHighest],
  ];

  for (const [surfaceName, surfaceHex] of containerSurfaces) {
    check(`outline / ${surfaceName}`, tokens.outline, surfaceHex, 3.0);
  }

  check(
    "inversePrimary / inverseSurface",
    tokens.inversePrimary,
    tokens.inverseSurface,
    3.0
  );

  return {
    passed: failures.length === 0,
    failures,
  };
}

/**
 * Extracts a vibrant, readable accent color from an image URL using an offscreen canvas.
 * Falls back to Cinema Gold (#f2c66d) if sampling fails or the image is too dark/desaturated.
 */
export async function extractAccentColor(imageUrl: string): Promise<string> {
  if (typeof window === "undefined") return DEFAULT_ACCENT;

  return new Promise((resolve) => {
    const img = new window.Image();
    img.crossOrigin = "anonymous";

    img.onload = () => {
      try {
        const size = 24;
        const canvas = document.createElement("canvas");
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext("2d");
        if (!ctx) return resolve(DEFAULT_ACCENT);

        ctx.drawImage(img, 0, 0, size, size);
        const { data } = ctx.getImageData(0, 0, size, size);

        let bestR = 242;
        let bestG = 198;
        let bestB = 109;
        let bestScore = -1;

        for (let i = 0; i < data.length; i += 4) {
          const r = data[i];
          const g = data[i + 1];
          const b = data[i + 2];
          const a = data[i + 3];
          if (a < 128) continue;

          const max = Math.max(r, g, b);
          const min = Math.min(r, g, b);
          const l = (max + min) / 2 / 255;
          const d = max - min;
          const s = d === 0 ? 0 : d / (1 - Math.abs(2 * l - 1)) / 255;

          // Prefer vibrant colors that aren't too dark or washed out on dark cinema surfaces
          if (l < 0.25 || l > 0.85) continue;
          const score = s * (1 - Math.abs(l - 0.55));
          if (score > bestScore) {
            bestScore = score;
            bestR = r;
            bestG = g;
            bestB = b;
          }
        }

        if (bestScore < 0.1) return resolve(DEFAULT_ACCENT);

        resolve(rgbToHex(bestR, bestG, bestB));
      } catch {
        resolve(DEFAULT_ACCENT);
      }
    };

    img.onerror = () => resolve(DEFAULT_ACCENT);
    img.src = imageUrl;
  });
}
