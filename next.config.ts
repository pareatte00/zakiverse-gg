import type { NextConfig } from "next"
import createNextIntlPlugin from "next-intl/plugin"

const nextConfig: NextConfig = {
  output: "standalone",
  async rewrites() {
    return []
  },
  // Opening packs moved to Home, and the shop is gone.
  async redirects() {
    return [ "/packs", "/shop" ].map((source) => ({ source, destination: "/", permanent: false }))
  },
  // Browsers ask for public files again on every visit, and the drawings came in after the cards.
  async headers() {
    return [
      {
        source:  "/:folder(event|cosmetics|packs|foil|nav)/:path*",
        headers: [ { key: "Cache-Control", value: "public, max-age=86400, stale-while-revalidate=2592000" } ],
      },
    ]
  },
  images: {
    remotePatterns: [],
  },
  devIndicators: false,
}
const withNextIntl = createNextIntlPlugin()

export default withNextIntl(nextConfig)
