import { createEvidenceDiagnostics } from "./evidence-diagnostics.mjs";
import { candidateSelectionDecision, selectOperationalCandidates } from "./candidate-selection.mjs";
import {
  evaluateOperationalDraft,
  loadOperationalDraftContext,
} from "./operational-draft-runner.mjs";
import { createDryRunSuccessIteration } from "./operational-dry-run-report.mjs";

function uniqueValues(iterations, selectValue) {
  return [...new Set(iterations.map(selectValue))];
}

function generationAttemptCountOf(iteration) {
  return iteration.status === "SUCCESS"
    ? iteration.generationAttemptCount
    : iteration.error.generationAttemptCount;
}

function writerAttemptCountOf(iteration) {
  return iteration.status === "SUCCESS" ? iteration.writerDiagnostics.attemptCount : 0;
}

export function resolveStabilityMetric(successfulCount, uniqueValueCount) {
  if (successfulCount < 2) {
    return null;
  }
  return uniqueValueCount === 1;
}

export function summarizeDryRunStability(iterations) {
  if (!Array.isArray(iterations)) {
    throw new Error("Dry-run iterations must be an array.");
  }

  const successfulIterations = iterations.filter((iteration) => iteration.status === "SUCCESS");
  const primaryKeywordIds = uniqueValues(
    successfulIterations,
    (iteration) => iteration.selection.primaryKeywordId,
  );
  const topicKeys = uniqueValues(
    successfulIterations,
    (iteration) => iteration.selection.topicKey,
  );
  const eventKeys = uniqueValues(
    successfulIterations,
    (iteration) => iteration.selection.eventKey,
  );
  const contentHashes = uniqueValues(
    successfulIterations,
    (iteration) => iteration.contentHash,
  );
  const successfulCount = successfulIterations.length;
  const generationAttemptCounts = iterations.map(generationAttemptCountOf);
  const writerAttemptCounts = iterations.map(writerAttemptCountOf);

  return {
    attemptedCount: iterations.length,
    successfulCount,
    failedCount: iterations.length - successfulCount,
    repairedCount: iterations.filter(
      (iteration, index) =>
        generationAttemptCounts[index] > 1 || writerAttemptCounts[index] > 1,
    ).length,
    fallbackCount: successfulIterations.filter(
      (iteration) => iteration.writerDiagnostics.fallbackUsed,
    ).length,
    comparisonEligible: successfulCount >= 2,
    fullySuccessful: iterations.length > 0 && successfulCount === iterations.length,
    stablePrimaryKeyword: resolveStabilityMetric(successfulCount, primaryKeywordIds.length),
    stableTopicKey: resolveStabilityMetric(successfulCount, topicKeys.length),
    stableEventKey: resolveStabilityMetric(successfulCount, eventKeys.length),
    stableContent: resolveStabilityMetric(successfulCount, contentHashes.length),
    primaryKeywordIds,
    topicKeys,
    eventKeys,
    contentHashes,
    generationAttemptCounts,
    writerAttemptCounts,
  };
}

function defaultSleep(milliseconds) {
  return new Promise((resolve) => setTimeout(resolve, milliseconds));
}

function toDryRunError(error) {
  return {
    name: error instanceof Error ? error.name : "Error",
    message: error instanceof Error ? error.message : String(error),
    generationAttemptCount: Number.isInteger(error?.generationAttemptCount)
      ? error.generationAttemptCount
      : 1,
    ...(typeof error?.code === "string" ? { code: error.code } : {}),
    ...(error?.details && typeof error.details === "object" ? { details: error.details } : {}),
    ...(error?.generationDiagnostics && typeof error.generationDiagnostics === "object"
      ? { generationDiagnostics: error.generationDiagnostics }
      : {}),
    failureStage: error?.failureStage ?? "SELECTION",
  };
}

export async function runOperationalDraftDryRun({
  config,
  apiClient,
  editorialPlanner,
  editorialWriter = null,
  castResearchClient = null,
  duplicatePolicy,
  now = new Date(),
  sleepImpl = defaultSleep,
  keywordId = null,
}) {
  const context = selectOperationalCandidates(
    await loadOperationalDraftContext({ config, apiClient, now }),
    keywordId,
  );
  const iterations = [];

  for (let index = 0; context.candidates.length > 0 && index < config.dryRunCount; index += 1) {
    try {
      const evaluation = await evaluateOperationalDraft({
        context,
        editorialPlanner,
        editorialWriter,
        castResearchClient,
        duplicatePolicy,
      });
      const { draft } = evaluation;
      const evidenceDiagnostics = createEvidenceDiagnostics({
        editorialFormat: draft.manifest.editorial.format,
        generatedAt: context.generatedAt,
        evidence: draft.manifest.evidence,
      });

      iterations.push(
        createDryRunSuccessIteration({
          iteration: index + 1,
          evaluation,
          evidenceDiagnostics,
        }),
      );
    } catch (error) {
      iterations.push({
        iteration: index + 1,
        status: "FAILED",
        error: toDryRunError(error),
      });
    }

    if (index < config.dryRunCount - 1 && config.dryRunIntervalMs > 0) {
      await sleepImpl(config.dryRunIntervalMs);
    }
  }

  return {
    schemaVersion: 5,
    mode: "DRY_RUN",
    generatedAt: context.generatedAt,
    historyFrom: context.historyFrom,
    candidateCount: context.candidateSelection.candidateCount,
    candidateSelection: context.candidateSelection,
    ...(context.candidates.length === 0
      ? { duplicateDecision: candidateSelectionDecision(context) }
      : {}),
    recentContentCount: context.recentContents.length,
    stability: summarizeDryRunStability(iterations),
    iterations,
  };
}
