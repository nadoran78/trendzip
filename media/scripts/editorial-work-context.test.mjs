import assert from "node:assert/strict";
import test from "node:test";

import {
  createWorkCastContext,
  hasPotentialCastRelationSource,
  requiresWorkCastContext,
} from "./editorial-work-context.mjs";
import { EDITORIAL_PLAN_VALIDATION_CODES } from "./editorial-plan-validation.mjs";

const candidate = { keyword: "스캔들", category: "작품" };
const selection = { castMembers: ["손예진", "지창욱"] };
const factCards = [
  {
    factId: "fact-1",
    sourceField: "DESCRIPTION",
    sourceExcerpt: "손예진과 지창욱이 주연으로 출연하는 스캔들",
    evidenceRole: "PERSON_WORK_LINK",
  },
];

test("screen-work categories require verified cast context", () => {
  const result = createWorkCastContext({ candidate, selection, factCards });

  assert.equal(requiresWorkCastContext(candidate), true);
  assert.deepEqual(result, {
    required: true,
    castMembers: [
      { name: "손예진", factId: "fact-1" },
      { name: "지창욱", factId: "fact-1" },
    ],
  });
});

test("tag-only or relation-free person evidence cannot verify cast", () => {
  assert.throws(
    () =>
      createWorkCastContext({
        candidate,
        selection,
        factCards: [
          {
            ...factCards[0],
            sourceField: "TAG",
            sourceExcerpt: "손예진",
          },
        ],
      }),
    (error) => error.code === EDITORIAL_PLAN_VALIDATION_CODES.WORK_CAST_CONTEXT_REQUIRED,
  );
});

test("non-screen-work categories do not require cast context", () => {
  assert.deepEqual(
    createWorkCastContext({
      candidate: { keyword: "신곡", category: "음악" },
      selection: { castMembers: [] },
      factCards: [],
    }),
    { required: false, castMembers: [] },
  );
});

test("screen-work candidates need a title or description with a cast relation before selection", () => {
  assert.equal(
    hasPotentialCastRelationSource({
      ...candidate,
      relatedVideos: [
        {
          title: "스캔들 | 공식 예고편",
          description: "조선시대를 배경으로 한 사랑 이야기입니다.",
          tags: ["손예진", "지창욱"],
        },
      ],
    }),
    false,
  );
  assert.equal(
    hasPotentialCastRelationSource({
      ...candidate,
      relatedVideos: [
        { title: "손예진·지창욱 주연 스캔들", description: "공식 예고편" },
      ],
    }),
    true,
  );
});
