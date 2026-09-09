import assert from "node:assert/strict";
import test from "node:test";

import {
  CAST_RESEARCH_STATUSES,
  createGeminiCastResearch,
} from "./gemini-cast-research.mjs";

const workCandidate = {
  keyword: "스캔들",
  category: "드라마",
};

function response({ castMembers = ["손예진", "지창욱"], supports = null } = {}) {
  return new Response(
    JSON.stringify({
      candidates: [
        {
          finishReason: "STOP",
          content: { parts: [{ text: JSON.stringify({ castMembers }) }] },
          groundingMetadata: {
            groundingChunks: [
              { web: { title: "Netflix", uri: "https://www.netflix.com/kr/title/scandal" } },
              { web: { title: "작품 소개", uri: "https://example.com/scandal-cast" } },
            ],
            groundingSupports:
              supports ?? [
                { segment: { text: "손예진이 출연합니다." }, groundingChunkIndices: [0] },
                { segment: { text: "지창욱이 출연합니다." }, groundingChunkIndices: [1] },
              ],
          },
        },
      ],
    }),
    { status: 200, headers: { "Content-Type": "application/json" } },
  );
}

function createResearch(fetchImpl) {
  return createGeminiCastResearch({
    apiKey: "test-key",
    baseUrl: "https://generativelanguage.googleapis.com/v1beta",
    model: "gemini-test",
    fetchImpl,
  });
}

test("cast research skips Google Search for a non-screen-work candidate", async () => {
  const research = createResearch(async () => {
    throw new Error("Google Search must not be called.");
  });

  const result = await research.research({ candidate: { keyword: "브이로그", category: "일상" } });

  assert.equal(result.status, CAST_RESEARCH_STATUSES.NOT_APPLICABLE);
  assert.deepEqual(result.castMembers, []);
});

test("cast research preserves cast names and attaches Google Search grounding sources when present", async () => {
  let requestBody;
  const research = createResearch(async (url, init) => {
    requestBody = JSON.parse(init.body);
    return response();
  });

  const result = await research.research({ candidate: workCandidate });

  assert.deepEqual(requestBody.tools, [{ google_search: {} }]);
  assert.equal(Object.hasOwn(requestBody.generationConfig, "responseJsonSchema"), false);
  assert.equal(result.status, CAST_RESEARCH_STATUSES.FOUND);
  assert.deepEqual(result.castMembers, [
    {
      name: "손예진",
      sources: [{ title: "Netflix", url: "https://www.netflix.com/kr/title/scandal" }],
    },
    {
      name: "지창욱",
      sources: [{ title: "작품 소개", url: "https://example.com/scandal-cast" }],
    },
  ]);
  assert.deepEqual(result.unattributedCastMembers, []);
});

test("cast research preserves an ungrounded cast name for review instead of dropping it", async () => {
  const research = createResearch(async () =>
    response({
      castMembers: ["손예진"],
      supports: [{ segment: { text: "작품 예고편이 공개됐습니다." }, groundingChunkIndices: [0] }],
    }),
  );

  const result = await research.research({ candidate: workCandidate });

  assert.equal(result.status, CAST_RESEARCH_STATUSES.FOUND);
  assert.deepEqual(result.castMembers, [{ name: "손예진", sources: [] }]);
  assert.deepEqual(result.sources, []);
  assert.deepEqual(result.unattributedCastMembers, ["손예진"]);
});

test("cast research exposes request failures so the runner can add a warning", async () => {
  const research = createResearch(async () => new Response("service unavailable", { status: 503 }));

  await assert.rejects(
    () => research.research({ candidate: workCandidate }),
    (error) => error.code === "CAST_RESEARCH_REQUEST_FAILED",
  );
});
