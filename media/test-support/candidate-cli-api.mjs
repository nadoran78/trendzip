import { appendFileSync } from "node:fs";
import { createCanonicalTopicKey } from "../scripts/editorial-draft-composer.mjs";
import { formatSeoulLocalDateTime } from "../scripts/operations-time.mjs";

// Loaded only by child-process CLI tests. Every request is intercepted and logged.
globalThis.fetch = async (input, options = {}) => {
  const url = new URL(input);
  appendFileSync(process.env.MEDIA_TEST_CALL_LOG, `${options.method ?? "GET"} ${url.pathname}\n`);
  let data;
  if (url.origin !== "https://candidate-api.test" || options.method !== "GET") {
    throw new Error(`Unexpected generation or mutation request: ${url}`);
  }
  if (url.pathname === "/api/keywords") {
    const generation = url.searchParams.get("generation");
    data = { generation, keywords: generation === "TEEN" ? [{ id: 101 }] : [] };
  } else if (url.pathname === "/api/ops/media/keywords/101") {
    data = {
      keywordId: 101, keyword: "메이드 인 코리아", generation: "TEEN", rank: 1,
      explain: "작품 공개", sourceCrawlRunId: 501,
      snapshotAt: formatSeoulLocalDateTime(new Date()),
      relatedVideos: [{ videoId: "video-101", title: "메인 예고편" }],
    };
  } else if (url.pathname === "/api/ops/media/contents") {
    data = { contents: [{
      id: 10, status: "DRAFT", topicKey: createCanonicalTopicKey("메이드 인 코리아"),
    }] };
  } else {
    throw new Error(`Unexpected API path: ${url.pathname}`);
  }
  return Response.json({ success: true, data, error: null });
};
