import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "AMOLÍ",
    short_name: "AMOLÍ",
    description: "Activewear premium para la mujer real. Hecho en Costa Rica.",
    start_url: "/",
    display: "standalone",
    background_color: "#faf6f2",
    theme_color: "#39000f",
    lang: "es-CR",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
