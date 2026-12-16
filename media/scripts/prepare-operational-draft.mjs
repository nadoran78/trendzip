import { resolve } from "node:path";
import { fileURLToPath } from "node:url";

import { evaluateDuplicatePolicy } from "./duplicate-policy.mjs";
import { parseDraftCliOptions } from "./draft-cli-options.mjs";
import { writeOperationalDraftManifest } from "./draft-manifest-writer.mjs";
import { createGeminiEditorialPlanner } from "./gemini-editorial-planner.mjs";
import { createGeminiEditorialWriter } from "./gemini-editorial-writer.mjs";
import { createGeminiCastResearch } from "./gemini-cast-research.mjs";
import { prepareOperationalDraft } from "./operational-draft-runner.mjs";
import { loadOperationalDraftConfig } from "./operations-config.mjs";
import { createTrendzipApiClient } from "./trendzip-api.mjs";

const scriptsDirectory = fileURLToPath(new URL(".", import.meta.url));
const mediaDirectory = resolve(scriptsDirectory, "..");
const options = parseDraftCliOptions(process.argv.slice(2));
const outputDirectory = resolve(mediaDirectory, options.outputDirectory ?? "out/operational-drafts");
const config = loadOperationalDraftConfig();
const apiClient = createTrendzipApiClient({
  baseUrl: config.apiBaseUrl,
  mediaOperationsApiKey: config.mediaOperationsApiKey,
  cloudflareAccess: config.cloudflareAccess,
  timeoutMs: config.requestTimeoutMs,
});
const editorialPlanner = createGeminiEditorialPlanner({
  apiKey: config.geminiApiKey,
  baseUrl: config.geminiBaseUrl,
  model: config.geminiModel,
  timeoutMs: config.requestTimeoutMs,
  repairDelayMs: config.geminiRepairDelayMs,
});
const editorialWriter = createGeminiEditorialWriter({
  apiKey: config.geminiApiKey,
  baseUrl: config.geminiBaseUrl,
  model: config.geminiModel,
  timeoutMs: config.requestTimeoutMs,
  repairDelayMs: config.geminiRepairDelayMs,
});
const castResearchClient = createGeminiCastResearch({
  apiKey: config.geminiApiKey,
  baseUrl: config.geminiBaseUrl,
  model: config.geminiModel,
  timeoutMs: config.requestTimeoutMs,
});

const result = await prepareOperationalDraft({
  config,
  apiClient,
  editorialPlanner,
  editorialWriter,
  castResearchClient,
  duplicatePolicy: evaluateDuplicatePolicy,
  keywordId: options.keywordId,
});

if (!result.manifest) {
  process.stdout.write(`${JSON.stringify(result, null, 2)}\n`);
  process.exitCode = 2;
} else {
  const outputPath = await writeOperationalDraftManifest({
    manifest: result.manifest,
    outputDirectory,
  });
  process.stdout.write(
    `${JSON.stringify(
      {
        shortformContentId: result.reservation.id,
        generationAttemptCount: result.generationAttemptCount,
        writerDiagnostics: result.writerDiagnostics,
        duplicateDecision: result.duplicateDecision,
        candidateSelection: result.candidateSelection,
        reviewWarnings: result.manifest.reviewWarnings,
        outputPath,
      },
      null,
      2,
    )}\n`,
  );
}
