import { findRecentTopicContent } from "./duplicate-policy.mjs";
import { createCanonicalTopicKey } from "./editorial-draft-composer.mjs";

export function describeCandidateEligibility(candidates, recentContents) {
  return candidates.map((candidate) => {
    const topicKey = createCanonicalTopicKey(candidate.keyword);
    const conflict = findRecentTopicContent(topicKey, recentContents);
    return {
      keywordId: candidate.keywordId,
      keyword: candidate.keyword,
      generation: candidate.generation,
      rank: candidate.rank,
      topicKey,
      eligible: !conflict,
      reason: conflict ? "RECENT_TOPIC" : "NO_DUPLICATE",
      conflictingContentId: conflict?.id ?? null,
    };
  });
}

export function selectOperationalCandidates(context, keywordId = null) {
  const eligibility = describeCandidateEligibility(context.candidates, context.recentContents);
  const requested = eligibility.find((candidate) => candidate.keywordId === keywordId);
  const candidates = context.candidates.filter((candidate, index) =>
    eligibility[index].eligible && (keywordId === null || candidate.keywordId === keywordId),
  );
  const reason = keywordId !== null && !requested
    ? "KEYWORD_NOT_AVAILABLE"
    : keywordId !== null && !requested.eligible
      ? "RECENT_TOPIC"
      : candidates.length === 0
        ? "NO_ELIGIBLE_CANDIDATE"
        : null;

  return {
    ...context,
    sourceCandidates: context.candidates,
    candidates,
    candidateSelection: {
      requestedKeywordId: keywordId,
      candidateCount: eligibility.length,
      eligibleCandidateCount: eligibility.filter((candidate) => candidate.eligible).length,
      selectedCandidateCount: candidates.length,
      reason,
      candidates: eligibility,
    },
  };
}

export function candidateSelectionDecision(context) {
  const { reason, requestedKeywordId, candidates } = context.candidateSelection;
  return {
    action: requestedKeywordId !== null && reason === "KEYWORD_NOT_AVAILABLE" ? "BLOCK" : "HOLD",
    reason,
    conflictingContentId: candidates.find((candidate) =>
      candidate.keywordId === requestedKeywordId,
    )?.conflictingContentId ?? null,
  };
}
