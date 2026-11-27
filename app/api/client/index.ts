import axios from "axios";

const API_PREFIX = process.env.API_PREFIX || "api";
const VERSION = process.env.API_VERSION || "v1";

const rawBaseUrl =
  process.env.NEXT_ACTIVE_BASE_URL ||
  (process.env.APP_ENV === "production"
    ? process.env.NEXT_PROD_BASE_URL || "https://crm-server-ygs1.onrender.com"
    : process.env.NEXT_DEV_BASE_URL || "http://localhost:5000");

// Build normalized URL ending with /api/v1/
const cleanedBase = rawBaseUrl.replace(/\/+$/, "");
export const API_CLIENT_URL = cleanedBase.includes(`/${API_PREFIX}/`)
  ? `${cleanedBase}/`
  : `${cleanedBase}/${API_PREFIX}/${VERSION}/`;

export const apiClient = axios.create({
  baseURL: API_CLIENT_URL,
  headers: {
    "Content-Type": "application/json",
  },
});

// Interceptor to attach JWT token and normalize relative URLs
apiClient.interceptors.request.use((config) => {
  // Strip leading slash from url so baseURL prefix is preserved
  if (config.url && config.url.startsWith("/")) {
    config.url = config.url.substring(1);
  }

  // Attach token from localStorage or cookies in browser
  if (typeof window !== "undefined") {
    const token =
      localStorage.getItem("token") ||
      document.cookie
        .split("; ")
        .find((row) => row.startsWith("token="))
        ?.split("=")[1];

    if (token && !config.headers.Authorization) {
      config.headers.Authorization = `Bearer ${token}`;
    }
  }

  return config;
});
