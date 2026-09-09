import { EDITORIAL_PLAN_VALIDATION_CODES, EditorialPlanValidationError } from "./editorial-plan-validation.mjs";

const SCREEN_WORK_CATEGORIES = new Set(["작품", "드라마", "영화", "시리즈"]);
const CAST_SOURCE_FIELDS = new Set(["TITLE", "DESCRIPTION"]);
const CAST_RELATION_PATTERN = /(?:출연|주연|캐스팅|cast)/iu;

function normalize(value) {
  return value.normalize("NFKC").replace(/\s+/gu, "").toLocaleLowerCase("ko-KR");
}

function isNonEmptyString(value) {
  return typeof value === "string" && value.trim().length > 0;
}

export function requiresWorkCastContext(candidate) {
  if (!isNonEmptyString(candidate?.category)) return false;
  return SCREEN_WORK_CATEGORIES.has(candidate.category.trim());
}

export function hasPotentialCastRelationSource(candidate) {
  if (!requiresWorkCastContext(candidate)) return true;
  if (!Array.isArray(candidate?.relatedVideos)) return false;
  return candidate.relatedVideos.some((video) =>
    [video?.title, video?.description].some(
      (sourceText) => isNonEmptyString(sourceText) && CAST_RELATION_PATTERN.test(sourceText),
    ),
  );
}

function castEvidenceFacts(factCards) {
  return factCards.filter(
    (factCard) =>
      factCard?.evidenceRole === "PERSON_WORK_LINK" &&
      CAST_SOURCE_FIELDS.has(factCard.sourceField) &&
      CAST_RELATION_PATTERN.test(factCard.sourceExcerpt),
  );
}

function validationError(message, details) {
  return new EditorialPlanValidationError(
    EDITORIAL_PLAN_VALIDATION_CODES.WORK_CAST_CONTEXT_REQUIRED,
    message,
    details,
  );
}

export function createWorkCastContext({ candidate, selection, factCards }) {
  const required = requiresWorkCastContext(candidate);
  if (!required) return Object.freeze({ required: false, castMembers: [] });

  const names = Array.isArray(selection?.castMembers)
    ? selection.castMembers.map((name) => (typeof name === "string" ? name.trim() : ""))
    : [];
  if (names.length < 1 || names.length > 3 || names.some((name) => name.length === 0)) {
    throw validationError("Screen-work selections must include between one and three cast members.", {
      field: "castMembers",
      category: candidate.category,
    });
  }
  if (new Set(names.map(normalize)).size !== names.length) {
    throw validationError("castMembers must not contain duplicates.", {
      field: "castMembers",
      castMembers: names,
    });
  }

  const facts = castEvidenceFacts(Array.isArray(factCards) ? factCards : []);
  if (facts.length === 0) {
    throw validationError(
      "Screen-work selections require a PERSON_WORK_LINK excerpt that explicitly states cast, starring, or casting.",
      {
        field: "evidenceSelections",
        category: candidate.category,
        allowedSourceFields: [...CAST_SOURCE_FIELDS],
        requiredEvidenceRole: "PERSON_WORK_LINK",
      },
    );
  }

  const castMembers = names.map((name) => {
    const fact = facts.find((item) => normalize(item.sourceExcerpt).includes(normalize(name)));
    if (!fact) {
      throw validationError(
        "Every cast member must appear in a verified cast evidence excerpt.",
        {
          field: "castMembers",
          castMember: name,
          allowedEvidence: facts.map((item) => ({
            factId: item.factId,
            sourceField: item.sourceField,
            sourceExcerpt: item.sourceExcerpt,
          })),
        },
      );
    }
    return Object.freeze({ name, factId: fact.factId });
  });

  return Object.freeze({ required: true, castMembers: Object.freeze(castMembers) });
}
