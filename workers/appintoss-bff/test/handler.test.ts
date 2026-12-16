import { describe, expect, it, vi } from "vitest";

import { handleRequest } from "../src/handler";
import type { Env, ResponseCache, WorkerRuntime } from "../src/types";

const API_BASE_URL = "https://api-trendzip.nadoran.com";
const SERVICE_ORIGIN = "https://trendzip.apps.tossmini.com";
const PRIVATE_APPS_ORIGIN = "https://trendzip.private-apps.tossmini.com";
const LEGACY_SERVICE_ORIGIN = "https://trendzip.web.tossmini.com";
const LEGACY_PRIVATE_WEB_ORIGIN = "https://trendzip.private-web.tossmini.com";

describe("appintoss BFF", () => {
  it("forwards only an allowed read request with Worker-owned Access headers", async () => {
    const upstreamRequests: Request[] = [];
    const { context, settle } = createExecutionContext();
    const response = await handleRequest(
      createRequest("/api/feed?generation=TEEN", {
        headers: {
          Authorization: "Bearer client-token",
          "CF-Access-Client-Id": "client-id",
          "CF-Access-Client-Secret": "client-secret",
          Cookie: "session=client-cookie",
          Origin: SERVICE_ORIGIN,
        },
      }),
      createEnv(),
      context,
      createRuntime(async (request) => {
        upstreamRequests.push(request);
        return jsonResponse({ success: true, data: { generation: "TEEN" }, error: null });
      }),
    );
    await settle();
    const upstreamRequest = upstreamRequests.at(0);

    if (!upstreamRequest) {
      throw new Error("The allowed request must call the upstream exactly once.");
    }

    expect(response.status).toBe(200);
    expect(response.headers.get("Access-Control-Allow-Origin")).toBe(SERVICE_ORIGIN);
    expect(upstreamRequests).toHaveLength(1);
    expect(upstreamRequest.url).toBe(`${API_BASE_URL}/api/feed?generation=TEEN`);
    expect(upstreamRequest.headers.get("Accept")).toBe("application/json");
    expect(upstreamRequest.headers.get("CF-Access-Client-Id")).toBe("worker-client-id");
    expect(upstreamRequest.headers.get("CF-Access-Client-Secret")).toBe("worker-client-secret");
    expect(upstreamRequest.headers.get("Authorization")).toBeNull();
    expect(upstreamRequest.headers.get("Cookie")).toBeNull();
    expect(upstreamRequest.redirect).toBe("manual");
    expect(response.headers.get("Set-Cookie")).toBeNull();
  });

  it("rejects unsupported routes, queries, and methods before contacting the upstream", async () => {
    let requestCount = 0;
    const runtime = createRuntime(async () => {
      requestCount += 1;
      return jsonResponse({ success: true, data: {}, error: null });
    });
    const { context } = createExecutionContext();

    const invalidGeneration = await handleRequest(
      createRequest("/api/feed?generation=ADULT"),
      createEnv(),
      context,
      runtime,
    );
    const duplicateQuery = await handleRequest(
      createRequest("/api/keywords?generation=TEEN&generation=TWENTY"),
      createEnv(),
      context,
      runtime,
    );
    const unsupportedPath = await handleRequest(
      createRequest("/api/ops/media/shortform-content"),
      createEnv(),
      context,
      runtime,
    );
    const postRequest = await handleRequest(
      createRequest("/api/feed?generation=TEEN", { method: "POST" }),
      createEnv(),
      context,
      runtime,
    );

    expect(invalidGeneration.status).toBe(400);
    expect(duplicateQuery.status).toBe(400);
    expect(unsupportedPath.status).toBe(404);
    expect(postRequest.status).toBe(405);
    expect(postRequest.headers.get("Allow")).toBe("GET, OPTIONS");
    expect(requestCount).toBe(0);
  });

  it("returns CORS headers only for current Apps in Toss service and QR origins", async () => {
    const { context } = createExecutionContext();
    const runtime = createRuntime(async () =>
      jsonResponse({ success: true, data: { generation: "TEEN" }, error: null }),
    );

    const serviceResponse = await handleRequest(
      createRequest("/api/feed?generation=TEEN", {
        headers: { Origin: SERVICE_ORIGIN },
      }),
      createEnv(),
      context,
      runtime,
    );
    const privateAppsResponse = await handleRequest(
      createRequest("/api/feed?generation=TEEN", {
        headers: { Origin: PRIVATE_APPS_ORIGIN },
      }),
      createEnv(),
      context,
      runtime,
    );
    const rejectedOriginResponse = await handleRequest(
      createRequest("/api/feed?generation=TEEN", {
        headers: { Origin: "https://untrusted.example.com" },
      }),
      createEnv(),
      context,
      runtime,
    );
    const legacyServiceResponse = await handleRequest(
      createRequest("/api/feed?generation=TEEN", {
        headers: { Origin: LEGACY_SERVICE_ORIGIN },
      }),
      createEnv(),
      context,
      runtime,
    );
    const legacyPrivateWebResponse = await handleRequest(
      createRequest("/api/feed?generation=TEEN", {
        headers: { Origin: LEGACY_PRIVATE_WEB_ORIGIN },
      }),
      createEnv(),
      context,
      runtime,
    );

    expect(serviceResponse.headers.get("Access-Control-Allow-Origin")).toBe(SERVICE_ORIGIN);
    expect(privateAppsResponse.headers.get("Access-Control-Allow-Origin")).toBe(PRIVATE_APPS_ORIGIN);
    expect(privateAppsResponse.headers.get("Vary")).toContain("Origin");
    expect(rejectedOriginResponse.headers.get("Access-Control-Allow-Origin")).toBeNull();
    expect(legacyServiceResponse.headers.get("Access-Control-Allow-Origin")).toBeNull();
    expect(legacyPrivateWebResponse.headers.get("Access-Control-Allow-Origin")).toBeNull();
  });

  it("handles only valid GET preflight requests without calling the upstream", async () => {
    let requestCount = 0;
    const runtime = createRuntime(async () => {
      requestCount += 1;
      return jsonResponse({ success: true, data: {}, error: null });
    });
    const { context } = createExecutionContext();

    const response = await handleRequest(
      createRequest("/api/keywords?generation=TWENTY", {
        headers: {
          "Access-Control-Request-Method": "GET",
          Origin: SERVICE_ORIGIN,
        },
        method: "OPTIONS",
      }),
      createEnv(),
      context,
      runtime,
    );
    const invalidMethodResponse = await handleRequest(
      createRequest("/api/feed?generation=TEEN", {
        headers: {
          "Access-Control-Request-Method": "POST",
          Origin: SERVICE_ORIGIN,
        },
        method: "OPTIONS",
      }),
      createEnv(),
      context,
      runtime,
    );

    expect(response.status).toBe(204);
    expect(response.headers.get("Access-Control-Allow-Methods")).toBe("GET, OPTIONS");
    expect(response.headers.get("Access-Control-Allow-Origin")).toBe(SERVICE_ORIGIN);
    expect(invalidMethodResponse.status).toBe(400);
    expect(invalidMethodResponse.headers.get("Access-Control-Allow-Origin")).toBe(SERVICE_ORIGIN);
    expect(requestCount).toBe(0);
  });

  it("caches successful upstream responses without caching an Origin-specific header", async () => {
    let requestCount = 0;
    const cache = new MemoryCache();
    const runtime = createRuntime(
      async () => {
        requestCount += 1;
        return jsonResponse({ success: true, data: { generation: "TEEN" }, error: null });
      },
      cache,
    );
    const firstContext = createExecutionContext();

    const firstResponse = await handleRequest(
      createRequest("/api/feed?generation=TEEN", {
        headers: { Origin: SERVICE_ORIGIN },
      }),
      createEnv(),
      firstContext.context,
      runtime,
    );
    await firstContext.settle();

    const secondContext = createExecutionContext();
    const secondResponse = await handleRequest(
      createRequest("/api/feed?generation=TEEN", {
        headers: { Origin: PRIVATE_APPS_ORIGIN },
      }),
      createEnv(),
      secondContext.context,
      runtime,
    );

    expect(firstResponse.headers.get("Cache-Control")).toBe("public, max-age=0, s-maxage=30");
    expect(secondResponse.headers.get("Access-Control-Allow-Origin")).toBe(PRIVATE_APPS_ORIGIN);
    expect(requestCount).toBe(1);
  });

  it("returns a generic timeout response when the upstream aborts", async () => {
    const { context } = createExecutionContext();
    const response = await handleRequest(
      createRequest("/api/keywords/12/explain"),
      createEnv(),
      context,
      createRuntime(async () => {
        const error = new Error("request aborted");
        error.name = "AbortError";
        throw error;
      }),
    );

    expect(response.status).toBe(504);
    expect(await response.json()).toMatchObject({
      error: { code: "UPSTREAM_TIMEOUT" },
      success: false,
    });
  });

  it("logs a sanitized upstream failure before returning a generic response", async () => {
    const logError = vi.spyOn(console, "error").mockImplementation(() => undefined);

    try {
      const { context } = createExecutionContext();
      const response = await handleRequest(
        createRequest("/api/keywords?generation=TEEN"),
        createEnv(),
        context,
        createRuntime(async () => {
          throw new TypeError("upstream connection failed");
        }),
      );

      expect(response.status).toBe(502);
      expect(await response.json()).toMatchObject({
        error: { code: "UPSTREAM_UNAVAILABLE" },
        success: false,
      });
      expect(logError).toHaveBeenCalledWith("Apps in Toss BFF upstream request failed", {
        errorMessage: "upstream connection failed",
        errorName: "TypeError",
        upstreamHost: "api-trendzip.nadoran.com",
      });
      expect(JSON.stringify(logError.mock.calls)).not.toContain("worker-client-secret");
    } finally {
      logError.mockRestore();
    }
  });

  it("does not expose an upstream redirect to the client", async () => {
    const logError = vi.spyOn(console, "error").mockImplementation(() => undefined);

    try {
      const { context } = createExecutionContext();
      const response = await handleRequest(
        createRequest("/api/keywords?generation=TEEN"),
        createEnv(),
        context,
        createRuntime(async () =>
          new Response(null, {
            headers: { Location: "https://api-trendzip.nadoran.com/cdn-cgi/access/login" },
            status: 302,
          }),
        ),
      );

      expect(response.status).toBe(502);
      expect(await response.json()).toMatchObject({
        error: { code: "UPSTREAM_UNAVAILABLE" },
        success: false,
      });
      expect(response.headers.get("Location")).toBeNull();
      expect(logError).toHaveBeenCalledWith("Apps in Toss BFF upstream request redirected", {
        upstreamHost: "api-trendzip.nadoran.com",
        upstreamStatus: 302,
      });
      expect(JSON.stringify(logError.mock.calls)).not.toContain("cdn-cgi/access/login");
    } finally {
      logError.mockRestore();
    }
  });

  it("does not call the upstream when the Worker Access secret is missing", async () => {
    let requestCount = 0;
    const { context } = createExecutionContext();
    const response = await handleRequest(
      createRequest("/api/keywords/12/explain"),
      createEnv({ CF_ACCESS_CLIENT_SECRET: "" }),
      context,
      createRuntime(async () => {
        requestCount += 1;
        return jsonResponse({ success: true, data: {}, error: null });
      }),
    );

    expect(response.status).toBe(503);
    expect(requestCount).toBe(0);
  });
});

function createEnv(overrides: Partial<Env> = {}): Env {
  return {
    ALLOWED_ORIGINS: `${SERVICE_ORIGIN},${PRIVATE_APPS_ORIGIN}`,
    API_BASE_URL,
    CACHE_TTL_SECONDS: "30",
    CF_ACCESS_CLIENT_ID: "worker-client-id",
    CF_ACCESS_CLIENT_SECRET: "worker-client-secret",
    REQUEST_TIMEOUT_MS: "8000",
    ...overrides,
  };
}

function createRequest(path: string, init?: RequestInit): Request {
  return new Request(`https://app-api-trendzip.nadoran.com${path}`, init);
}

function createRuntime(
  fetchImplementation: (request: Request) => Promise<Response>,
  cache: ResponseCache = new MemoryCache(),
): WorkerRuntime {
  return {
    cache,
    fetch: fetchImplementation,
  };
}

function createExecutionContext(): {
  context: ExecutionContext;
  settle: () => Promise<void>;
} {
  const pending: Promise<unknown>[] = [];

  return {
    context: {
      waitUntil(promise: Promise<unknown>) {
        pending.push(promise);
      },
    } as ExecutionContext,
    settle: async () => {
      await Promise.all(pending);
    },
  };
}

function jsonResponse(body: unknown, status = 200): Response {
  return Response.json(body, {
    headers: {
      "Content-Type": "application/json",
      "Set-Cookie": "must-not-reach-the-client=true",
    },
    status,
  });
}

class MemoryCache implements ResponseCache {
  private readonly responses = new Map<string, Response>();

  async match(request: Request): Promise<Response | undefined> {
    return this.responses.get(request.url)?.clone();
  }

  async put(request: Request, response: Response): Promise<void> {
    this.responses.set(request.url, response.clone());
  }
}
