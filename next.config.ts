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
  images: {
    remotePatterns: [],
  },
  devIndicators: false,
}
const withNextIntl = createNextIntlPlugin()

export default withNextIntl(nextConfig)
