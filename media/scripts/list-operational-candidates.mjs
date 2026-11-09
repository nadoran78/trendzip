import { selectOperationalCandidates } from "./candidate-selection.mjs";
import { loadOperationalDraftContext } from "./operational-draft-runner.mjs";
import { loadOperationalCandidateConfig } from "./operations-config.mjs";
import { createTrendzipApiClient } from "./trendzip-api.mjs";

if (process.argv.length > 2) throw new Error("Usage: npm run draft:candidates");
const config = loadOperationalCandidateConfig();
const apiClient = createTrendzipApiClient({
  baseUrl: config.apiBaseUrl,
  mediaOperationsApiKey: config.mediaOperationsApiKey,
  cloudflareAccess: config.cloudflareAccess,
  timeoutMs: config.requestTimeoutMs,
});
const context = selectOperationalCandidates(await loadOperationalDraftContext({ config, apiClient }));
process.stdout.write(`${JSON.stringify({
  generatedAt: context.generatedAt,
  historyFrom: context.historyFrom,
  ...context.candidateSelection,
}, null, 2)}\n`);
