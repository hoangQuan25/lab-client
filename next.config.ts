import type { NextConfig } from "next";
import { PHASE_PRODUCTION_BUILD } from "next/constants";

export default function createNextConfig(phase: string): NextConfig {
  return {
    output: "export",
    trailingSlash: true,
    images: {
      unoptimized: true,
    },
    ...(phase === PHASE_PRODUCTION_BUILD
      ? {
          experimental: {
            turbopackPluginRuntimeStrategy: "workerThreads",
          },
        }
      : {}),
    turbopack: {
      rules: {
        "*.css": {
          loaders: ["@tailwindcss/turbopack"],
          as: "*.css",
        },
      },
    },
  };
}
