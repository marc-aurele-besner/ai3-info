/** @type {import('next').NextConfig} */
const nextConfig = {
  transpilePackages: ["three"],
  turbopack: {
    resolveAlias: {
      fs: {
        browser: "./empty.ts",
      },
    },
  },
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "ai3.info",
        pathname: "/**",
      },
    ],
  },
  async headers() {
    return [
      {
        // No X-Frame-Options or frame-ancestors: other sites may embed these
        // pages. They are public and read-only, with no session or signing to
        // clickjack. Restrict framing again before adding either.
        source: "/(.*)",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
          { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" },
        ],
      },
      {
        // Crawlable so assistants can fetch readings, but raw JSON should not
        // compete with the pages in search results.
        source: "/api/:path*",
        headers: [{ key: "X-Robots-Tag", value: "noindex" }],
      },
    ];
  },
  experimental: {
    optimizePackageImports: [
      "react",
      "react-dom",
      "three",
    ],
  },
};

export default nextConfig;
