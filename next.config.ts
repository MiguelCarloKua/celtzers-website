import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // The old address of the tool.
  redirects: async () => [{ source: "/generator", destination: "/", permanent: false }],
};

export default nextConfig;
