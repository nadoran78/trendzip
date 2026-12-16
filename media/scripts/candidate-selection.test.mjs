import assert from "node:assert/strict";
import test from "node:test";
import { describeCandidateEligibility, selectOperationalCandidates } from "./candidate-selection.mjs";
import { DUPLICATE_BLOCKING_STATUSES } from "./duplicate-policy.mjs";
import { createCanonicalTopicKey } from "./editorial-draft-composer.mjs";

const candidates = [
  { keywordId: 1, keyword: "메이드 인 코리아", generation: "TEEN", rank: 1 },
  { keywordId: 2, keyword: "  메이드  인 코리아 ", generation: "TWENTY", rank: 2 },
  { keywordId: 3, keyword: "새 작품", generation: "TEEN", rank: 3 },
];
const topicKey = createCanonicalTopicKey(candidates[0].keyword);

test("every active status excludes a canonical topic across generations and whitespace", () => {
  for (const status of DUPLICATE_BLOCKING_STATUSES) {
    const result = describeCandidateEligibility(candidates, [{ id: 10, status, topicKey }]);
    assert.deepEqual(result.map(({ eligible }) => eligible), [false, false, true]);
    assert.equal(result[0].reason, "RECENT_TOPIC");
    assert.equal(result[1].conflictingContentId, 10);
  }
});

test("rejected and retired history do not exclude a topic", () => {
  const result = describeCandidateEligibility(candidates, [
    { id: 10, status: "REJECTED", topicKey },
    { id: 11, status: "RETIRED", topicKey },
  ]);
  assert.ok(result.every(({ eligible }) => eligible));
});

test("manual selection never substitutes another candidate or bypasses recent topics", () => {
  const context = { candidates, recentContents: [{ id: 10, status: "DRAFT", topicKey }] };
  const automatic = selectOperationalCandidates(context);
  assert.deepEqual(automatic.candidates.map(({ keywordId }) => keywordId), [3]);
  assert.equal(automatic.candidateSelection.candidateCount, 3);
  assert.equal(automatic.candidateSelection.eligibleCandidateCount, 1);
  const held = selectOperationalCandidates(context, 2);
  assert.equal(held.candidates.length, 0);
  assert.equal(held.candidateSelection.reason, "RECENT_TOPIC");
  const unknown = selectOperationalCandidates(context, 99);
  assert.equal(unknown.candidates.length, 0);
  assert.equal(unknown.candidateSelection.reason, "KEYWORD_NOT_AVAILABLE");
  assert.deepEqual(selectOperationalCandidates(context, 3).candidates, [candidates[2]]);
});
