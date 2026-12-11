const DEFAULT_ACCENT = "#e5c07b";

/**
 * Extracts a vibrant, readable accent color from an image URL using an offscreen canvas.
 * Falls back to the default warm gold accent if sampling fails or the image is too dark/desaturated.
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

        let bestR = 229;
        let bestG = 192;
        let bestB = 123;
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

          // Prefer vibrant colors that aren't too dark or washed out on #060608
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

        // Boost lightness slightly if needed so text/buttons on #060608 stay crisp
        const toHex = (n: number) => Math.min(255, Math.max(0, Math.round(n))).toString(16).padStart(2, "0");
        resolve(`#${toHex(bestR)}${toHex(bestG)}${toHex(bestB)}`);
      } catch {
        resolve(DEFAULT_ACCENT);
      }
    };

    img.onerror = () => resolve(DEFAULT_ACCENT);
    img.src = imageUrl;
  });
}
