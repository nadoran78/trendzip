export type RouteDecision =
  | {
      type: "allowed";
      upstreamPath: string;
    }
  | {
      type: "invalid-request";
    }
  | {
      type: "not-found";
    };

const SUPPORTED_GENERATIONS = new Set(["TEEN", "TWENTY"]);
const KEYWORD_EXPLAIN_PATH = /^\/api\/keywords\/([1-9]\d*)\/explain$/;

export function resolveReadRoute(url: URL): RouteDecision {
  if (url.pathname === "/api/feed" || url.pathname === "/api/keywords") {
    const generation = getGeneration(url.searchParams);

    if (generation === null) {
      return { type: "invalid-request" };
    }

    return {
      type: "allowed",
      upstreamPath: `${url.pathname}?generation=${generation}`,
    };
  }

  const keywordExplainMatch = KEYWORD_EXPLAIN_PATH.exec(url.pathname);

  if (keywordExplainMatch) {
    if (url.search) {
      return { type: "invalid-request" };
    }

    return {
      type: "allowed",
      upstreamPath: `/api/keywords/${keywordExplainMatch[1]}/explain`,
    };
  }

  return { type: "not-found" };
}

function getGeneration(searchParams: URLSearchParams): string | null {
  const entries = [...searchParams.entries()];

  if (entries.length !== 1 || entries[0]?.[0] !== "generation") {
    return null;
  }

  const generation = entries[0][1];
  return SUPPORTED_GENERATIONS.has(generation) ? generation : null;
}
