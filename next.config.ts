import type { NextConfig } from "next";
import fs from "fs";
import path from "path";

// Read the actual user-written NODE_ENV from .env because Next.js CLI overrides process.env.NODE_ENV to 'development' in dev mode
function getCustomEnv(): string {
  try {
    const envPath = path.resolve(process.cwd(), ".env");
    if (fs.existsSync(envPath)) {
      const content = fs.readFileSync(envPath, "utf-8");
      for (const line of content.split("\n")) {
        const trimmed = line.trim();
        if (trimmed.startsWith("NODE_ENV=")) {
          return trimmed.replace("NODE_ENV=", "").replace(/["']/g, "").trim();
        }
      }
    }
  } catch {}
  return process.env.NODE_ENV || "development";
}

const customEnv = getCustomEnv();
const isProd = customEnv === "production";

const devUrl = process.env.NEXT_DEV_BASE_URL || "http://localhost:5000";
const prodUrl = process.env.NEXT_PROD_BASE_URL || "https://crm-server-ygs1.onrender.com";
const activeBaseUrl = isProd ? prodUrl : devUrl;

const nextConfig: NextConfig = {
  env: {
    NEXT_DEV_BASE_URL: devUrl,
    NEXT_PROD_BASE_URL: prodUrl,
    APP_ENV: customEnv,
    NEXT_ACTIVE_BASE_URL: activeBaseUrl,
    API_PREFIX: process.env.API_PREFIX || "api",
    API_VERSION: process.env.API_VERSION || "v1",
  },
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "images.unsplash.com",
      },
    ],
  },
};

export default nextConfig;
