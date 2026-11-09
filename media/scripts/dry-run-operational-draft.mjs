import { resolve } from "node:path";
import { fileURLToPath } from "node:url";

import { evaluateDuplicatePolicy } from "./duplicate-policy.mjs";
import { parseDraftCliOptions } from "./draft-cli-options.mjs";
import { writeOperationalDryRunReport } from "./draft-manifest-writer.mjs";
import { createGeminiEditorialPlanner } from "./gemini-editorial-planner.mjs";
import { createGeminiEditorialWriter } from "./gemini-editorial-writer.mjs";
import { createGeminiCastResearch } from "./gemini-cast-research.mjs";
import { runOperationalDraftDryRun } from "./operational-dry-run.mjs";
import { loadOperationalDraftConfig } from "./operations-config.mjs";
import { createTrendzipApiClient } from "./trendzip-api.mjs";

const scriptsDirectory = fileURLToPath(new URL(".", import.meta.url));
const mediaDirectory = resolve(scriptsDirectory, "..");
const options = parseDraftCliOptions(process.argv.slice(2));
const outputDirectory = resolve(mediaDirectory, options.outputDirectory ?? "out/operational-dry-runs");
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

const report = await runOperationalDraftDryRun({
  config,
  apiClient,
  editorialPlanner,
  editorialWriter,
  castResearchClient,
  duplicatePolicy: evaluateDuplicatePolicy,
  keywordId: options.keywordId,
});
const outputPath = await writeOperationalDryRunReport({ report, outputDirectory });

process.stdout.write(
  `${JSON.stringify(
    {
      mode: report.mode,
      generatedAt: report.generatedAt,
      candidateCount: report.candidateCount,
      candidateSelection: report.candidateSelection,
      ...(report.duplicateDecision ? { duplicateDecision: report.duplicateDecision } : {}),
      recentContentCount: report.recentContentCount,
      stability: report.stability,
      iterations: report.iterations.map((iteration) =>
        iteration.status === "FAILED"
          ? {
              iteration: iteration.iteration,
              status: iteration.status,
              error: iteration.error,
            }
          : {
              iteration: iteration.iteration,
              status: iteration.status,
              generationAttemptCount: iteration.generationAttemptCount,
              ...(iteration.repairDiagnostics
                ? { repairDiagnostics: iteration.repairDiagnostics }
                : {}),
              writerDiagnostics: iteration.writerDiagnostics,
              primaryKeywordId: iteration.selection.primaryKeywordId,
              primaryKeywordWord: iteration.selection.primaryKeywordWord,
              topicKey: iteration.selection.topicKey,
              eventKey: iteration.selection.eventKey,
              wouldReserve: iteration.wouldReserve,
              duplicateDecision: iteration.duplicateDecision,
              evidenceDiagnostics: iteration.evidenceDiagnostics,
              reviewWarnings: iteration.reviewWarnings,
            },
      ),
      outputPath,
    },
    null,
    2,
  )}\n`,
);

if (report.duplicateDecision) {
  process.exitCode = 2;
} else if (report.stability.successfulCount === 0) {
  process.exitCode = 1;
}
