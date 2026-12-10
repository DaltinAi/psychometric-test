import type { NextConfig } from "next";

// The Career Compass API runs as its own service. Point COMPASS_URL at it
// (e.g. http://localhost:8787) and the browser can call /api/v1 on this site.
// Alternatively set NEXT_PUBLIC_API_BASE to the full API URL (needs CORS on the API).
const nextConfig: NextConfig = {
  async rewrites() {
    const target = process.env.COMPASS_URL;
    return target ? [{ source: "/api/v1/:path*", destination: `${target}/api/v1/:path*` }] : [];
  },
};

export default nextConfig;
