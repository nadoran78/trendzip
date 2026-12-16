const SCREEN_WORK_CATEGORIES = new Set(["작품", "드라마", "영화", "시리즈"]);

export const CAST_RESEARCH_STATUSES = Object.freeze({
  NOT_APPLICABLE: "NOT_APPLICABLE",
  NOT_FOUND: "NOT_FOUND",
  FOUND: "FOUND",
});

export class CastResearchError extends Error {
  constructor(code, message, details = {}) {
    super(message);
    this.name = "CastResearchError";
    this.code = code;
    this.details = Object.freeze({ ...details });
  }
}

function normalizeText(value) {
  return value.normalize("NFKC").replace(/\s+/gu, "").toLocaleLowerCase("ko-KR");
}

function normalizeName(value) {
  if (typeof value !== "string") return null;
  const normalized = value.normalize("NFKC").replace(/\s+/gu, " ").trim();
  return normalized.length > 0 ? normalized : null;
}

function notFoundResult() {
  return Object.freeze({
    status: CAST_RESEARCH_STATUSES.NOT_FOUND,
    castMembers: [],
    sources: [],
    unattributedCastMembers: [],
  });
}

export function isScreenWorkCandidate(candidate) {
  return (
    typeof candidate?.category === "string" &&
    SCREEN_WORK_CATEGORIES.has(candidate.category.normalize("NFKC").trim())
  );
}

export function buildCastResearchPrompt(candidate) {
  return [
    "너는 한국 영상 작품의 출연진을 확인하는 보조 조사자다.",
    "Google Search 결과로만 아래 작품의 공식·신뢰할 수 있는 출연진 정보를 확인한다.",
    "동명이인·동명 작품은 제외하고, 작품과 출연 관계가 명시적으로 확인되는 배우만 최대 3명 적는다.",
    "확인할 수 없거나 작품을 특정할 수 없으면 빈 배열을 반환한다.",
    "작품의 줄거리, 반응, 공개일 등 다른 사실은 쓰지 않는다.",
    "마크다운이나 설명 없이 아래 JSON만 반환한다.",
    '{"castMembers":["배우 이름"]}',
    "",
    `작품명: ${candidate.keyword}`,
    `분류: ${candidate.category}`,
  ].join("\n");
}

function extractResponseText(payload) {
  const candidate = payload?.candidates?.[0];
  if (!candidate) {
    throw new CastResearchError(
      "CAST_RESEARCH_INVALID_RESPONSE",
      "Gemini cast research response did not contain a candidate.",
    );
  }
  if (candidate.finishReason && candidate.finishReason !== "STOP") {
    throw new CastResearchError(
      "CAST_RESEARCH_INVALID_RESPONSE",
      `Gemini cast research response was not completed. finishReason=${candidate.finishReason}`,
    );
  }
  const text = candidate.content?.parts
    ?.map((part) => part?.text?.trim())
    .filter(Boolean)
    .join("\n");
  if (!text) {
    throw new CastResearchError(
      "CAST_RESEARCH_INVALID_RESPONSE",
      "Gemini cast research response did not contain text.",
    );
  }
  return { candidate, text };
}

function parseCastMembers(text) {
  const jsonText = text
    .trim()
    .replace(/^```(?:json)?\s*/iu, "")
    .replace(/\s*```$/u, "");
  let parsed;
  try {
    parsed = JSON.parse(jsonText);
  } catch {
    throw new CastResearchError(
      "CAST_RESEARCH_INVALID_RESPONSE",
      "Gemini cast research response text is not valid JSON.",
    );
  }
  if (!Array.isArray(parsed?.castMembers)) {
    throw new CastResearchError(
      "CAST_RESEARCH_INVALID_RESPONSE",
      "Gemini cast research response must contain a castMembers array.",
    );
  }
  if (parsed.castMembers.length > 3) {
    throw new CastResearchError(
      "CAST_RESEARCH_INVALID_RESPONSE",
      "Gemini cast research response must contain at most three cast members.",
    );
  }

  const names = [];
  const seen = new Set();
  for (const value of parsed.castMembers) {
    const name = normalizeName(value);
    if (!name) {
      throw new CastResearchError(
        "CAST_RESEARCH_INVALID_RESPONSE",
        "Gemini cast research response contains an invalid cast member name.",
      );
    }
    const key = normalizeText(name);
    if (!seen.has(key)) {
      seen.add(key);
      names.push(name);
    }
  }
  return names;
}

function attachGroundingSources(candidate, castMembers) {
  const groundingMetadata = candidate.groundingMetadata;
  const chunks = groundingMetadata?.groundingChunks ?? [];
  const sourcesByIndex = new Map(
    chunks.flatMap((chunk, index) => {
      const title = chunk?.web?.title?.trim();
      const url = chunk?.web?.uri?.trim();
      return title && url ? [[index, { title, url }]] : [];
    }),
  );
  const supports = groundingMetadata?.groundingSupports ?? [];

  const members = castMembers.map((name) => {
    const normalizedName = normalizeText(name);
    const sourceMap = new Map();
    for (const support of supports) {
      const segment = support?.segment?.text;
      if (typeof segment !== "string" || !normalizeText(segment).includes(normalizedName)) continue;
      for (const chunkIndex of support.groundingChunkIndices ?? []) {
        const source = sourcesByIndex.get(chunkIndex);
        if (source) sourceMap.set(source.url, source);
      }
    }
    return { name, sources: [...sourceMap.values()] };
  });
  const sources = new Map(
    members.flatMap((member) => member.sources.map((source) => [source.url, source])),
  );
  return {
    members,
    sources: [...sources.values()],
    unattributedCastMembers: members
      .filter((member) => member.sources.length === 0)
      .map((member) => member.name),
  };
}

async function createHttpError(response) {
  let message;
  try {
    const payload = await response.json();
    message = payload?.error?.message;
  } catch {
    // Preserve a useful HTTP-only diagnostic when Gemini does not return JSON.
  }
  return new CastResearchError(
    "CAST_RESEARCH_REQUEST_FAILED",
    `Gemini cast research request failed with HTTP ${response.status}${message ? `: ${message}` : "."}`,
    { status: response.status },
  );
}

export function createGeminiCastResearch({
  apiKey,
  baseUrl,
  model,
  timeoutMs = 15_000,
  fetchImpl = globalThis.fetch,
}) {
  if (typeof apiKey !== "string" || apiKey.trim().length === 0) {
    throw new Error("GEMINI_API_KEY is required to create cast research.");
  }
  if (typeof fetchImpl !== "function") throw new Error("A fetch implementation is required.");

  return Object.freeze({
    async research({ candidate }) {
      if (!isScreenWorkCandidate(candidate)) {
        return Object.freeze({
          status: CAST_RESEARCH_STATUSES.NOT_APPLICABLE,
          castMembers: [],
          sources: [],
          unattributedCastMembers: [],
        });
      }

      const response = await fetchImpl(`${baseUrl}/models/${model}:generateContent`, {
        method: "POST",
        headers: {
          Accept: "application/json",
          "Content-Type": "application/json",
          "x-goog-api-key": apiKey,
        },
        body: JSON.stringify({
          contents: [{ role: "user", parts: [{ text: buildCastResearchPrompt(candidate) }] }],
          tools: [{ google_search: {} }],
          generationConfig: {
            temperature: 0,
            maxOutputTokens: 256,
            thinkingConfig: { thinkingLevel: "MINIMAL" },
          },
        }),
        signal: AbortSignal.timeout(timeoutMs),
      });
      if (!response.ok) throw await createHttpError(response);

      const { candidate: responseCandidate, text } = extractResponseText(await response.json());
      const requestedNames = parseCastMembers(text);
      if (requestedNames.length === 0) return notFoundResult();

      const { members, sources, unattributedCastMembers } = attachGroundingSources(
        responseCandidate,
        requestedNames,
      );
      return Object.freeze({
        status: CAST_RESEARCH_STATUSES.FOUND,
        castMembers: members.map((member) => Object.freeze({
          name: member.name,
          sources: Object.freeze(member.sources.map((source) => Object.freeze({ ...source }))),
        })),
        sources: Object.freeze(sources.map((source) => Object.freeze({ ...source }))),
        unattributedCastMembers: Object.freeze([...unattributedCastMembers]),
      });
    },
  });
}
