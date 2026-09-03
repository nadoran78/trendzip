import { handleRequest } from "./handler";
import type { Env } from "./types";

export default {
  fetch(request, env, context) {
    return handleRequest(request, env, context, {
      cache: caches.default,
      fetch: (upstreamRequest) => globalThis.fetch(upstreamRequest),
    });
  },
} satisfies ExportedHandler<Env>;
