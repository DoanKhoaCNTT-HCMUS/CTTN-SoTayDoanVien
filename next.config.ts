import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  serverExternalPackages: ["node:sqlite", "@huggingface/transformers", "onnxruntime-node"],
  images: {
    unoptimized: true,
  },
  outputFileTracingIncludes: {
    "/api/**": ["./kb-assets/**/*"],
  },
  outputFileTracingExcludes: {
    "*": [
      "./data/**/*",
      "node_modules/onnxruntime-node/**/*",
      "node_modules/@huggingface/transformers/**/*",
      "node_modules/sharp/**/*",
    ],
  },
};

export default nextConfig;
