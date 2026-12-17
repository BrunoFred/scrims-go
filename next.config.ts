import type { NextConfig } from "next";

// File watching with Docker on Windows: when the code lives on a Windows drive
// (C:\...), file change events often don't reach the container, so hot reload
// stops working. Setting WATCH_POLL_INTERVAL_MS makes Next.js poll for changes
// instead. Leave it empty if the project is cloned inside WSL2, where normal
// file events work and polling only costs CPU.
const pollIntervalMs = Number(process.env.WATCH_POLL_INTERVAL_MS) || undefined;

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  watchOptions: pollIntervalMs ? { pollIntervalMs } : undefined,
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
