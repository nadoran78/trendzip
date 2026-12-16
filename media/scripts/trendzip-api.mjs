const OPERATIONS_API_KEY_HEADER = "X-Media-Operations-Key";
const RETRYABLE_STATUSES = new Set([408, 500, 502, 503, 504]);

export class TrendzipApiError extends Error {
  constructor(message, { status, code, method, path, attempts } = {}) {
    super(message);
    this.name = "TrendzipApiError";
    this.status = status;
    this.code = code;
    this.method = method;
    this.path = path;
    this.attempts = attempts;
  }
}

async function readJson(response) {
  const text = await response.text();
  if (text.length === 0) return null;

  try {
    return JSON.parse(text);
  } catch {
    throw new TrendzipApiError(`Trendzip API response is not valid JSON. status=${response.status}`, {
      status: response.status,
    });
  }
}

function appendQuery(url, query) {
  for (const [key, value] of Object.entries(query ?? {})) {
    if (value !== null && value !== undefined) {
      url.searchParams.set(key, String(value));
    }
  }
}

export function createTrendzipApiClient({
  baseUrl,
  mediaOperationsApiKey,
  cloudflareAccess = null,
  timeoutMs = 15_000,
  fetchImpl = globalThis.fetch,
  retryDelayMs = 1000,
  sleepImpl = (milliseconds) => new Promise((resolve) => setTimeout(resolve, milliseconds)),
}) {
  if (typeof fetchImpl !== "function") {
    throw new Error("A fetch implementation is required.");
  }

  async function request(path, { method = "GET", query, body, operations = false } = {}) {
    const url = new URL(`${baseUrl}${path.startsWith("/") ? path : `/${path}`}`);
    appendQuery(url, query);

    const headers = new Headers({ Accept: "application/json" });
    if (body !== undefined) headers.set("Content-Type", "application/json");
    if (cloudflareAccess) {
      headers.set("CF-Access-Client-Id", cloudflareAccess.clientId);
      headers.set("CF-Access-Client-Secret", cloudflareAccess.clientSecret);
    }
    if (operations) headers.set(OPERATIONS_API_KEY_HEADER, mediaOperationsApiKey);

    const maximumAttempts = method === "GET" ? 2 : 1;
    for (let attempt = 1; attempt <= maximumAttempts; attempt += 1) {
      const signal = AbortSignal.timeout(timeoutMs);
      try {
        const response = await fetchImpl(url, {
          method,
          headers,
          body: body === undefined ? undefined : JSON.stringify(body),
          signal,
        });
        if (RETRYABLE_STATUSES.has(response.status) && attempt < maximumAttempts) {
          await response.body?.cancel();
          await sleepImpl(retryDelayMs);
          continue;
        }
        const payload = await readJson(response);

        if (!response.ok || payload?.success !== true || payload.data === null || payload.data === undefined) {
          throw new TrendzipApiError(
            payload?.error?.message ?? `Trendzip API request failed. status=${response.status}`,
            { status: response.status, code: payload?.error?.code },
          );
        }

        return payload.data;
      } catch (error) {
        const timedOut = error?.name === "TimeoutError" ||
          (signal.aborted && signal.reason?.name === "TimeoutError");
        const networkFailure = error instanceof TypeError && error.message === "fetch failed";
        const retryable = timedOut || networkFailure || RETRYABLE_STATUSES.has(error?.status);
        if (retryable && attempt < maximumAttempts) {
          await sleepImpl(retryDelayMs);
          continue;
        }
        if (error instanceof TrendzipApiError) {
          error.message = `${method} ${path} failed after ${attempt} attempt(s): ${error.message}`;
          Object.assign(error, { method, path, attempts: attempt });
          throw error;
        }
        if (timedOut || networkFailure) {
          throw new TrendzipApiError(
            `${method} ${path} ${timedOut ? `timed out (${timeoutMs}ms per attempt)` : "could not connect"} after ${attempt} attempt(s). Check the API connection or increase MEDIA_REQUEST_TIMEOUT_MS.`,
            { code: timedOut ? "REQUEST_TIMEOUT" : "NETWORK_ERROR", method, path, attempts: attempt },
          );
        }
        throw error;
      }
    }
  }

  return Object.freeze({
    async getKeywordList(generation) {
      const data = await request("/api/keywords", { query: { generation } });
      if (data.generation !== generation || !Array.isArray(data.keywords)) {
        throw new TrendzipApiError("Trendzip keyword list response has an invalid shape.");
      }
      return data;
    },
    async getKeywordDetail(keywordId) {
      const data = await request(`/api/ops/media/keywords/${keywordId}`, { operations: true });
      if (data.keywordId !== keywordId || typeof data.keyword !== "string") {
        throw new TrendzipApiError("Trendzip keyword detail response has an invalid shape.");
      }
      return data;
    },
    async getRecentShortformContents(from) {
      const data = await request("/api/ops/media/contents", {
        query: { from },
        operations: true,
      });
      if (!Array.isArray(data.contents)) {
        throw new TrendzipApiError("Trendzip shortform history response has an invalid shape.");
      }
      return data.contents;
    },
    async reserveDraft(draft) {
      const data = await request("/api/ops/media/contents", {
        method: "POST",
        body: draft,
        operations: true,
      });
      if (!Number.isInteger(data.id) || data.id < 1 || data.status !== "DRAFT") {
        throw new TrendzipApiError("Trendzip draft reservation response has an invalid shape.");
      }
      return data;
    },
    async registerRenderArtifact(shortformContentId, artifact) {
      const data = await request(
        `/api/ops/media/contents/${shortformContentId}/render-artifacts`,
        {
          method: "POST",
          body: artifact,
          operations: true,
        },
      );
      if (
        data?.content?.id !== shortformContentId ||
        data.content.status !== "REVIEW_REQUIRED" ||
        data?.artifact?.artifactHash !== artifact.artifactHash
      ) {
        throw new TrendzipApiError("Trendzip render artifact response has an invalid shape.");
      }
      return data;
    },
    async reviewRenderArtifact(shortformContentId, review) {
      const data = await request(`/api/ops/media/contents/${shortformContentId}/reviews`, {
        method: "POST",
        body: review,
        operations: true,
      });
      if (
        data?.content?.id !== shortformContentId ||
        data?.review?.artifactHash !== review.artifactHash ||
        data.review.decision !== review.decision
      ) {
        throw new TrendzipApiError("Trendzip render review response has an invalid shape.");
      }
      return data;
    },
  });
}
