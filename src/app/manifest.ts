import type { MetadataRoute } from "next"

export default function manifest(): MetadataRoute.Manifest {
  return {
    name:             "Zakiverse",
    short_name:       "Zakiverse",
    description:      "Open packs and collect anime cards",
    id:               "/",
    start_url:        "/",
    display:          "standalone",
    orientation:      "portrait",
    background_color: "#0c0a09",
    theme_color:      "#0c0a09",
    icons:            [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  }
}
