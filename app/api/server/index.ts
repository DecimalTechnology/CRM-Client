import axios from "axios";
import { cookies } from "next/headers";

const API_PREFIX = process.env.API_PREFIX || "api";
const VERSION = process.env.API_VERSION || "v1";

const rawBaseUrl =
  process.env.NEXT_ACTIVE_BASE_URL ||
  (process.env.APP_ENV === "production"
    ? process.env.NEXT_PROD_BASE_URL || "https://crm-server-ygs1.onrender.com"
    : process.env.NEXT_DEV_BASE_URL || "http://localhost:5000");

const cleanedBase = rawBaseUrl.replace(/\/+$/, "");
export const API_SERVER_URL = cleanedBase.includes(`/${API_PREFIX}/`)
  ? `${cleanedBase}/`
  : `${cleanedBase}/${API_PREFIX}/${VERSION}/`;

export const apiServer = axios.create({
  baseURL: API_SERVER_URL,
  headers: {
    "Content-Type": "application/json",
  },
});

// Normalize request url
apiServer.interceptors.request.use((config) => {
  if (config.url && config.url.startsWith("/")) {
    config.url = config.url.substring(1);
  }
  return config;
});

// Helper for server-side requests with token from next/headers
export async function getAuthServer(passedToken?: string) {
  let token = passedToken;
  if (!token) {
    try {
      const cookieStore = await cookies();
      token = cookieStore.get("token")?.value;
    } catch {
      // If outside request scope, continue without cookie
    }
  }

  return axios.create({
    baseURL: API_SERVER_URL,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
  });
}
