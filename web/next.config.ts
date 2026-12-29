import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  devIndicators: false,
  cacheComponents: true,
  partialPrefetching: true,
  // Two pages Jakub removed on 29 Dec 2026; old links land on the page that says the same.
  redirects: async () => ["/credits", "/placeholders"].map((source) => ({ source, destination: "/o-projektu", permanent: false })),
};

export default nextConfig;
