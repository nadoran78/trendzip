import { readAppConfig, type AppConfig } from "./config";
import { createPreflightResponse, getAllowedOrigin, withCors } from "./cors";
import { createErrorResponse, copyUpstreamResponse } from "./response";
import { resolveReadRoute } from "./route-policy";
import type { Env, WorkerRuntime } from "./types";

export async function handleRequest(
  request: Request,
  env: Env,
  context: ExecutionContext,
  runtime: WorkerRuntime,
): Promise<Response> {
  const configResult = readAppConfig(env);

  if (!configResult.ok) {
    return createErrorResponse(
      503,
      "BFF_CONFIGURATION_ERROR",
      "서비스 연결 설정을 확인할 수 없습니다.",
    );
  }

  const config = configResult.value;
  const origin = getAllowedOrigin(request, config);

  if (request.method === "OPTIONS") {
    return handlePreflight(request, origin);
  }

  if (request.method !== "GET") {
    return withCors(
      createMethodNotAllowedResponse(),
      origin,
    );
  }

  const route = resolveReadRoute(new URL(request.url));

  if (route.type === "invalid-request") {
    return withCors(
      createErrorResponse(
        400,
        "INVALID_REQUEST",
        "지원하지 않는 요청 형식입니다.",
      ),
      origin,
    );
  }

  if (route.type === "not-found") {
    return withCors(
      createErrorResponse(404, "NOT_FOUND", "요청한 경로를 찾을 수 없습니다."),
      origin,
    );
  }

  return withCors(
    await proxyReadRequest(route.upstreamPath, config, context, runtime),
    origin,
  );
}

function handlePreflight(request: Request, origin: string | null): Response {
  if (!origin) {
    return createErrorResponse(
      403,
      "CORS_ORIGIN_NOT_ALLOWED",
      "허용되지 않은 Origin입니다.",
    );
  }

  const requestedMethod = request.headers.get("Access-Control-Request-Method");
  const route = resolveReadRoute(new URL(request.url));

  if (requestedMethod !== "GET" || route.type !== "allowed") {
    return withCors(
      createErrorResponse(
        400,
        "INVALID_CORS_PREFLIGHT",
        "지원하지 않는 CORS 사전 요청입니다.",
      ),
      origin,
    );
  }

  return createPreflightResponse(origin);
}

async function proxyReadRequest(
  upstreamPath: string,
  config: AppConfig,
  context: ExecutionContext,
  runtime: WorkerRuntime,
): Promise<Response> {
  const upstreamUrl = new URL(upstreamPath, config.apiBaseUrl);
  const cacheKey = new Request(upstreamUrl, { method: "GET" });

  if (config.cacheTtlSeconds > 0) {
    const cachedResponse = await readCachedResponse(cacheKey, runtime);

    if (cachedResponse) {
      return cachedResponse;
    }
  }

  const upstreamResponse = await requestUpstream(upstreamUrl, config, runtime);
  const response = copyUpstreamResponse(upstreamResponse);

  if (upstreamResponse.ok && config.cacheTtlSeconds > 0) {
    response.headers.set(
      "Cache-Control",
      `public, max-age=0, s-maxage=${config.cacheTtlSeconds}`,
    );
    context.waitUntil(
      runtime.cache.put(cacheKey, response.clone()).catch(() => undefined),
    );
  }

  return response;
}

async function readCachedResponse(
  cacheKey: Request,
  runtime: WorkerRuntime,
): Promise<Response | null> {
  try {
    return (await runtime.cache.match(cacheKey)) ?? null;
  } catch {
    return null;
  }
}

async function requestUpstream(
  upstreamUrl: URL,
  config: AppConfig,
  runtime: WorkerRuntime,
): Promise<Response> {
  const abortController = new AbortController();
  const timeout = setTimeout(
    () => abortController.abort(),
    config.requestTimeoutMs,
  );

  try {
    const upstreamResponse = await runtime.fetch(
      new Request(upstreamUrl, {
        headers: {
          Accept: "application/json",
          "CF-Access-Client-Id": config.serviceToken.clientId,
          "CF-Access-Client-Secret": config.serviceToken.clientSecret,
        },
        method: "GET",
        redirect: "manual",
        signal: abortController.signal,
      }),
    );

    if (isRedirectResponse(upstreamResponse)) {
      logUpstreamRedirect(upstreamResponse, upstreamUrl);
      return createErrorResponse(
        502,
        "UPSTREAM_UNAVAILABLE",
        "트렌드 데이터를 일시적으로 불러올 수 없습니다.",
      );
    }

    return upstreamResponse;
  } catch (error) {
    if (isTimeoutError(error, abortController.signal)) {
      return createErrorResponse(
        504,
        "UPSTREAM_TIMEOUT",
        "트렌드 데이터를 불러오는 시간이 초과되었습니다.",
      );
    }

    logUpstreamRequestFailure(error, upstreamUrl);

    return createErrorResponse(
      502,
      "UPSTREAM_UNAVAILABLE",
      "트렌드 데이터를 일시적으로 불러올 수 없습니다.",
    );
  } finally {
    clearTimeout(timeout);
  }
}

function createMethodNotAllowedResponse(): Response {
  const response = createErrorResponse(
    405,
    "METHOD_NOT_ALLOWED",
    "GET 요청만 지원합니다.",
  );
  response.headers.set("Allow", "GET, OPTIONS");
  return response;
}

function isTimeoutError(error: unknown, signal: AbortSignal): boolean {
  return signal.aborted || (error instanceof Error && error.name === "AbortError");
}

function isRedirectResponse(response: Response): boolean {
  return response.status >= 300 && response.status < 400;
}

function logUpstreamRequestFailure(error: unknown, upstreamUrl: URL): void {
  const errorName = error instanceof Error ? error.name : "UnknownError";
  const errorMessage =
    error instanceof Error
      ? error.message
      : "Upstream fetch rejected with a non-Error value.";

  console.error("Apps in Toss BFF upstream request failed", {
    errorMessage,
    errorName,
    upstreamHost: upstreamUrl.host,
  });
}

function logUpstreamRedirect(response: Response, upstreamUrl: URL): void {
  console.error("Apps in Toss BFF upstream request redirected", {
    upstreamHost: upstreamUrl.host,
    upstreamStatus: response.status,
  });
}
