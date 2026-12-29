import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Serve the demo directly from public, outside the database-backed app layout.
  async rewrites() {
    return [{ source: "/test", destination: "/test.html" }];
  },
  async redirects() {
    return [
      {
        source: "/holdings",
        destination: "/",
        permanent: false,
      },
    ];
  },
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "financialmodelingprep.com",
        pathname: "/image-stock/**",
      },
    ],
  },
};

export default nextConfig;
