import type { AppConfig } from "./config";

export function getAllowedOrigin(
  request: Request,
  config: AppConfig,
): string | null {
  const origin = request.headers.get("Origin");

  return origin && config.allowedOrigins.has(origin) ? origin : null;
}

export function createPreflightResponse(origin: string): Response {
  const headers = new Headers({
    "Access-Control-Allow-Headers": "Content-Type",
    "Access-Control-Allow-Methods": "GET, OPTIONS",
    "Access-Control-Allow-Origin": origin,
    "Access-Control-Max-Age": "86400",
    Vary: "Origin",
  });

  return new Response(null, { status: 204, headers });
}

export function withCors(response: Response, origin: string | null): Response {
  if (!origin) {
    return response;
  }

  const headers = new Headers(response.headers);
  headers.set("Access-Control-Allow-Origin", origin);
  appendVary(headers, "Origin");

  return new Response(response.body, {
    headers,
    status: response.status,
    statusText: response.statusText,
  });
}

function appendVary(headers: Headers, value: string): void {
  const existingValues = headers
    .get("Vary")
    ?.split(",")
    .map((item) => item.trim())
    .filter(Boolean) ?? [];

  if (!existingValues.some((item) => item.toLowerCase() === value.toLowerCase())) {
    headers.set("Vary", [...existingValues, value].join(", "));
  }
}
