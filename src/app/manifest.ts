import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Syncflix - Absolute cinema",
    short_name: "Syncflix",
    description: "Modern cinema streaming interface powered by TMDB.",
    start_url: "/",
    display: "standalone",
    background_color: "#16130F",
    theme_color: "#16130F",
    icons: [
      {
        src: "/icon-192x192.png",
        sizes: "192x192",
        type: "image/png",
      },
      {
        src: "/icon-512x512.png",
        sizes: "512x512",
        type: "image/png",
      },
    ],
  };
}
