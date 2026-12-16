import { describe, expect, it } from "vitest";

import { readAppConfig } from "../src/config";
import type { Env } from "../src/types";

const baseEnv: Env = {
  API_BASE_URL: "https://api-trendzip.nadoran.com",
  ALLOWED_ORIGINS: "https://trendzip.apps.tossmini.com",
  CACHE_TTL_SECONDS: "30",
  CF_ACCESS_CLIENT_ID: "worker-client-id",
  CF_ACCESS_CLIENT_SECRET: "worker-client-secret",
  REQUEST_TIMEOUT_MS: "8000",
};

describe("readAppConfig", () => {
  it("allows HTTP only for local loopback origins", () => {
    const result = readAppConfig({
      ...baseEnv,
      ALLOWED_ORIGINS: "http://localhost:5173,http://127.0.0.1:5173,http://[::1]:5173",
    });

    expect(result.ok).toBe(true);
  });

  it("rejects HTTP origins outside the local loopback", () => {
    const result = readAppConfig({
      ...baseEnv,
      ALLOWED_ORIGINS: "http://untrusted.example.com",
    });

    expect(result.ok).toBe(false);
  });
});
