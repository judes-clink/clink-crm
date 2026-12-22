import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // crm/index.html is read when the page is served, so it has to be shipped with the site.
  outputFileTracingIncludes: { "/": ["./crm/index.html"] },
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
