import type { Env } from "./types";

const DEFAULT_REQUEST_TIMEOUT_MS = 8_000;
const DEFAULT_CACHE_TTL_SECONDS = 30;
const MAX_REQUEST_TIMEOUT_MS = 15_000;
const MAX_CACHE_TTL_SECONDS = 300;

export interface AppConfig {
  allowedOrigins: ReadonlySet<string>;
  apiBaseUrl: URL;
  cacheTtlSeconds: number;
  requestTimeoutMs: number;
  serviceToken: {
    clientId: string;
    clientSecret: string;
  };
}

export type AppConfigResult =
  | { ok: true; value: AppConfig }
  | { ok: false };

export function readAppConfig(env: Env): AppConfigResult {
  const apiBaseUrl = parseApiBaseUrl(env.API_BASE_URL);
  const allowedOrigins = parseAllowedOrigins(env.ALLOWED_ORIGINS);
  const requestTimeoutMs = parseBoundedInteger(
    env.REQUEST_TIMEOUT_MS,
    DEFAULT_REQUEST_TIMEOUT_MS,
    1_000,
    MAX_REQUEST_TIMEOUT_MS,
  );
  const cacheTtlSeconds = parseBoundedInteger(
    env.CACHE_TTL_SECONDS,
    DEFAULT_CACHE_TTL_SECONDS,
    0,
    MAX_CACHE_TTL_SECONDS,
  );
  const clientId = env.CF_ACCESS_CLIENT_ID?.trim();
  const clientSecret = env.CF_ACCESS_CLIENT_SECRET?.trim();

  if (
    apiBaseUrl === null ||
    allowedOrigins === null ||
    requestTimeoutMs === null ||
    cacheTtlSeconds === null ||
    !clientId ||
    !clientSecret
  ) {
    return { ok: false };
  }

  return {
    ok: true,
    value: {
      apiBaseUrl,
      allowedOrigins,
      cacheTtlSeconds,
      requestTimeoutMs,
      serviceToken: {
        clientId,
        clientSecret,
      },
    },
  };
}

function parseApiBaseUrl(value: string | undefined): URL | null {
  if (!value?.trim()) {
    return null;
  }

  try {
    const url = new URL(value);

    if (
      url.protocol !== "https:" ||
      url.username ||
      url.password ||
      url.search ||
      url.hash
    ) {
      return null;
    }

    return url;
  } catch {
    return null;
  }
}

function parseAllowedOrigins(value: string | undefined): ReadonlySet<string> | null {
  const origins = value
    ?.split(",")
    .map((origin) => origin.trim())
    .filter(Boolean);

  if (!origins?.length) {
    return null;
  }

  for (const origin of origins) {
    try {
      const url = new URL(origin);

      if (!isAllowedOriginProtocol(url) || url.origin !== origin) {
        return null;
      }
    } catch {
      return null;
    }
  }

  return new Set(origins);
}

function isAllowedOriginProtocol(url: URL): boolean {
  if (url.protocol === "https:") {
    return true;
  }

  return url.protocol === "http:" && isLoopbackHostname(url.hostname);
}

function isLoopbackHostname(hostname: string): boolean {
  return hostname === "localhost" || hostname === "127.0.0.1" || hostname === "[::1]";
}

function parseBoundedInteger(
  value: string | undefined,
  defaultValue: number,
  minimum: number,
  maximum: number,
): number | null {
  if (!value?.trim()) {
    return defaultValue;
  }

  if (!/^\d+$/.test(value)) {
    return null;
  }

  const parsed = Number(value);
  return Number.isSafeInteger(parsed) && parsed >= minimum && parsed <= maximum
    ? parsed
    : null;
}
