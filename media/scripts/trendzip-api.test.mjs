import assert from "node:assert/strict";
import test from "node:test";

import { createTrendzipApiClient, TrendzipApiError } from "./trendzip-api.mjs";

function jsonResponse(payload, init = {}) {
  return new Response(JSON.stringify(payload), {
    status: 200,
    headers: { "Content-Type": "application/json" },
    ...init,
  });
}

function createClient(fetchImpl) {
  return createTrendzipApiClient({
    baseUrl: "https://api.example.com",
    mediaOperationsApiKey: "operations-key",
    cloudflareAccess: { clientId: "access-id", clientSecret: "access-secret" },
    fetchImpl,
  });
}

test("keyword list request uses the generation query and Cloudflare service token", async () => {
  let captured;
  const client = createClient(async (url, init) => {
    captured = { url, init };
    return jsonResponse({
      success: true,
      data: { generation: "TEEN", keywords: [] },
      error: null,
    });
  });

  await client.getKeywordList("TEEN");

  assert.equal(captured.url.toString(), "https://api.example.com/api/keywords?generation=TEEN");
  assert.equal(captured.init.headers.get("CF-Access-Client-Id"), "access-id");
  assert.equal(captured.init.headers.get("CF-Access-Client-Secret"), "access-secret");
  assert.equal(captured.init.headers.has("X-Media-Operations-Key"), false);
});

test("shortform history request includes the operations API key", async () => {
  let captured;
  const client = createClient(async (url, init) => {
    captured = { url, init };
    return jsonResponse({ success: true, data: { contents: [] }, error: null });
  });

  await client.getRecentShortformContents("2026-07-22T12:00:00");

  assert.equal(
    captured.url.toString(),
    "https://api.example.com/api/ops/media/contents?from=2026-07-22T12%3A00%3A00",
  );
  assert.equal(captured.init.headers.get("X-Media-Operations-Key"), "operations-key");
});

test("media keyword detail request uses the protected operations endpoint", async () => {
  let captured;
  const client = createClient(async (url, init) => {
    captured = { url, init };
    return jsonResponse({
      success: true,
      data: { keywordId: 101, keyword: "메이드 인 코리아" },
      error: null,
    });
  });

  await client.getKeywordDetail(101);

  assert.equal(captured.url.toString(), "https://api.example.com/api/ops/media/keywords/101");
  assert.equal(captured.init.headers.get("X-Media-Operations-Key"), "operations-key");
});

test("reserve draft serializes the request body", async () => {
  let captured;
  const client = createClient(async (url, init) => {
    captured = { url, init };
    return jsonResponse({ success: true, data: { id: 1, status: "DRAFT" }, error: null });
  });

  await client.reserveDraft({ eventKey: "made-in-korea:release" });

  assert.equal(captured.init.method, "POST");
  assert.equal(captured.init.headers.get("Content-Type"), "application/json");
  assert.deepEqual(JSON.parse(captured.init.body), { eventKey: "made-in-korea:release" });
});

test("reserve draft rejects a response without a persisted draft ID", async () => {
  const client = createClient(async () =>
    jsonResponse({ success: true, data: { id: null, status: "DRAFT" }, error: null }),
  );

  await assert.rejects(
    () => client.reserveDraft({ eventKey: "made-in-korea:release" }),
    /reservation response has an invalid shape/,
  );
});

test("render artifact registration uses the protected content endpoint", async () => {
  let captured;
  const client = createClient(async (url, init) => {
    captured = { url, init };
    return jsonResponse({
      success: true,
      data: {
        content: { id: 1, status: "REVIEW_REQUIRED" },
        artifact: { artifactHash: "a".repeat(64) },
      },
      error: null,
    });
  });

  await client.registerRenderArtifact(1, { artifactHash: "a".repeat(64) });

  assert.equal(
    captured.url.toString(),
    "https://api.example.com/api/ops/media/contents/1/render-artifacts",
  );
  assert.equal(captured.init.method, "POST");
  assert.equal(captured.init.headers.get("X-Media-Operations-Key"), "operations-key");
});

test("render review sends an explicit human decision", async () => {
  let captured;
  const client = createClient(async (url, init) => {
    captured = { url, init };
    return jsonResponse({
      success: true,
      data: {
        content: { id: 1, status: "APPROVED" },
        review: { artifactHash: "a".repeat(64), decision: "APPROVED" },
      },
      error: null,
    });
  });
  const review = {
    artifactHash: "a".repeat(64),
    decision: "APPROVED",
    reviewer: "operator",
    reason: "전체 영상을 확인했습니다.",
  };

  await client.reviewRenderArtifact(1, review);

  assert.equal(captured.url.toString(), "https://api.example.com/api/ops/media/contents/1/reviews");
  assert.deepEqual(JSON.parse(captured.init.body), review);
});

test("API wrapper failure is exposed with status and error code", async () => {
  const client = createClient(async () =>
    jsonResponse(
      {
        success: false,
        data: null,
        error: { code: "UNAUTHORIZED", message: "Authentication is required." },
      },
      { status: 401 },
    ),
  );

  await assert.rejects(
    () => client.getRecentShortformContents("2026-07-22T12:00:00"),
    (error) =>
      error instanceof TrendzipApiError &&
      error.status === 401 &&
      error.code === "UNAUTHORIZED",
  );
});

test("GET timeout retries once with a fresh signal and returns the recovered detail", async () => {
  const signals = [];
  const waits = [];
  const client = createTrendzipApiClient({
    baseUrl: "https://api.example.com", timeoutMs: 15_000,
    sleepImpl: async (delay) => waits.push(delay),
    fetchImpl: async (url, { signal }) => {
      signals.push(signal);
      if (signals.length === 1) throw new DOMException("Aborted", "TimeoutError");
      return jsonResponse({ success: true, data: { keywordId: 101, keyword: "키워드" } });
    },
  });
  assert.equal((await client.getKeywordDetail(101)).keywordId, 101);
  assert.equal(signals.length, 2);
  assert.notEqual(signals[0], signals[1]);
  assert.deepEqual(waits, [1000]);
});

test("exhausted timeout reports the method, keyword ID, limit and attempt count without credentials", async () => {
  let calls = 0;
  const client = createTrendzipApiClient({
    baseUrl: "https://api.example.com", timeoutMs: 15_000,
    mediaOperationsApiKey: "secret-key",
    sleepImpl: async () => {},
    fetchImpl: async () => { calls += 1; throw new DOMException("Aborted", "TimeoutError"); },
  });
  await assert.rejects(() => client.getKeywordDetail(101), (error) => {
    assert.equal(error.code, "REQUEST_TIMEOUT");
    assert.equal(error.path, "/api/ops/media/keywords/101");
    assert.equal(error.attempts, 2);
    assert.match(error.message, /GET .*101.*15000ms.*2 attempt/);
    assert.doesNotMatch(error.message, /secret-key/);
    return true;
  });
  assert.equal(calls, 2);
});

test("GET retries transient HTTP failures and preserves the final API error", async () => {
  const statuses = [503, 502];
  const waits = [];
  const client = createTrendzipApiClient({
    baseUrl: "https://api.example.com",
    sleepImpl: async (delay) => waits.push(delay),
    fetchImpl: async () => jsonResponse({
      success: false, data: null, error: { code: "UPSTREAM_BUSY", message: "Busy" },
    }, { status: statuses.shift() }),
  });
  await assert.rejects(() => client.getKeywordDetail(101), (error) => {
    assert.equal(error.status, 502);
    assert.equal(error.code, "UPSTREAM_BUSY");
    assert.equal(error.attempts, 2);
    assert.match(error.message, /GET .*101.*Busy/);
    return true;
  });
  assert.deepEqual(waits, [1000]);
});

test("authentication failures and POST timeouts are never retried", async () => {
  for (const mode of ["auth", "post"]) {
    let calls = 0;
    const client = createTrendzipApiClient({
      baseUrl: "https://api.example.com",
      sleepImpl: () => assert.fail("No retry delay expected"),
      fetchImpl: async () => {
        calls += 1;
        if (mode === "post") throw new DOMException("Aborted", "TimeoutError");
        return jsonResponse({ success: false, data: null, error: { code: "UNAUTHORIZED" } }, { status: 401 });
      },
    });
    await assert.rejects(() => mode === "post" ? client.reserveDraft({}) : client.getKeywordDetail(101));
    assert.equal(calls, 1);
  }
});

test("GET network failure retries only once", async () => {
  let calls = 0;
  const client = createTrendzipApiClient({
    baseUrl: "https://api.example.com", sleepImpl: async () => {},
    fetchImpl: async () => { calls += 1; throw new TypeError("fetch failed"); },
  });
  await assert.rejects(() => client.getKeywordDetail(101), (error) => error.code === "NETWORK_ERROR");
  assert.equal(calls, 2);
});

test("timeout while reading the response body also retries with a fresh request", async () => {
  let calls = 0;
  const client = createTrendzipApiClient({
    baseUrl: "https://api.example.com", timeoutMs: 5, sleepImpl: async () => {},
    fetchImpl: async (url, { signal }) => {
      calls += 1;
      if (calls > 1) return jsonResponse({ success: true, data: { keywordId: 101, keyword: "키워드" } });
      return {
        ok: true, status: 200,
        text: () => new Promise((resolve, reject) => {
          const guard = setTimeout(() => reject(new Error("Expected response-body abort")), 1000);
          signal.addEventListener("abort", () => {
            clearTimeout(guard);
            reject(new DOMException("Body read aborted", "AbortError"));
          }, { once: true });
        }),
      };
    },
  });
  assert.equal((await client.getKeywordDetail(101)).keywordId, 101);
  assert.equal(calls, 2);
});
