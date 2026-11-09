const DEFAULT_GEMINI_BASE_URL = "https://generativelanguage.googleapis.com/v1beta";
const DEFAULT_GEMINI_MODEL = "gemini-3.1-flash-lite";
const DEFAULT_REQUEST_TIMEOUT_MS = 15_000;
const DEFAULT_CANDIDATE_LIMIT_PER_GENERATION = 10;
const DEFAULT_GEMINI_REPAIR_DELAY_MS = 3_500;
const DEFAULT_DRY_RUN_COUNT = 1;
const DEFAULT_DRY_RUN_INTERVAL_MS = 3_500;
const MAXIMUM_CANDIDATE_AGE_HOURS = 72;

function requireString(value, name) {
  if (typeof value !== "string" || value.trim().length === 0) {
    throw new Error(`${name} is required.`);
  }
  return value.trim();
}

function requireUrl(value, name) {
  const normalized = requireString(value, name).replace(/\/+$/, "");
  const parsed = new URL(normalized);
  if (!new Set(["http:", "https:"]).has(parsed.protocol)) {
    throw new Error(`${name} must use HTTP or HTTPS.`);
  }
  return normalized;
}

function parsePositiveInteger(value, name, defaultValue, maximum) {
  if (value === undefined || value === "") return defaultValue;

  const parsed = Number(value);
  if (!Number.isInteger(parsed) || parsed < 1 || parsed > maximum) {
    throw new Error(`${name} must be an integer between 1 and ${maximum}.`);
  }
  return parsed;
}

function parseNonNegativeInteger(value, name, defaultValue, maximum) {
  if (value === undefined || value === "") return defaultValue;

  const parsed = Number(value);
  if (!Number.isInteger(parsed) || parsed < 0 || parsed > maximum) {
    throw new Error(`${name} must be an integer between 0 and ${maximum}.`);
  }
  return parsed;
}

function loadCloudflareAccessCredentials(env) {
  const clientId = env.CLOUDFLARE_ACCESS_CLIENT_ID?.trim();
  const clientSecret = env.CLOUDFLARE_ACCESS_CLIENT_SECRET?.trim();

  if (Boolean(clientId) !== Boolean(clientSecret)) {
    throw new Error(
      "CLOUDFLARE_ACCESS_CLIENT_ID and CLOUDFLARE_ACCESS_CLIENT_SECRET must be configured together.",
    );
  }

  return clientId && clientSecret ? { clientId, clientSecret } : null;
}

export function loadMediaOperationsConfig(env = process.env) {
  return Object.freeze({
    apiBaseUrl: requireUrl(env.TRENDZIP_API_BASE_URL, "TRENDZIP_API_BASE_URL"),
    mediaOperationsApiKey: requireString(
      env.MEDIA_OPERATIONS_API_KEY,
      "MEDIA_OPERATIONS_API_KEY",
    ),
    cloudflareAccess: loadCloudflareAccessCredentials(env),
    requestTimeoutMs: parsePositiveInteger(
      env.MEDIA_REQUEST_TIMEOUT_MS,
      "MEDIA_REQUEST_TIMEOUT_MS",
      DEFAULT_REQUEST_TIMEOUT_MS,
      120_000,
    ),
  });
}

export function loadOperationalCandidateConfig(env = process.env) {
  return Object.freeze({
    ...loadMediaOperationsConfig(env),
    candidateDetailConcurrency: parsePositiveInteger(
      env.MEDIA_CANDIDATE_DETAIL_CONCURRENCY,
      "MEDIA_CANDIDATE_DETAIL_CONCURRENCY",
      3,
      10,
    ),
    candidateLimitPerGeneration: parsePositiveInteger(
      env.MEDIA_CANDIDATE_LIMIT_PER_GENERATION,
      "MEDIA_CANDIDATE_LIMIT_PER_GENERATION",
      DEFAULT_CANDIDATE_LIMIT_PER_GENERATION,
      20,
    ),
    historyWindowDays: 30,
    maximumCandidateAgeHours: MAXIMUM_CANDIDATE_AGE_HOURS,
  });
}

export function loadOperationalDraftConfig(env = process.env) {
  return Object.freeze({
    ...loadOperationalCandidateConfig(env),
    geminiApiKey: requireString(env.GEMINI_API_KEY, "GEMINI_API_KEY"),
    geminiBaseUrl: requireUrl(
      env.GEMINI_BASE_URL ?? DEFAULT_GEMINI_BASE_URL,
      "GEMINI_BASE_URL",
    ),
    geminiModel: requireString(
      env.GEMINI_EDITORIAL_MODEL ?? DEFAULT_GEMINI_MODEL,
      "GEMINI_EDITORIAL_MODEL",
    ),
    geminiRepairDelayMs: parseNonNegativeInteger(
      env.MEDIA_GEMINI_REPAIR_DELAY_MS,
      "MEDIA_GEMINI_REPAIR_DELAY_MS",
      DEFAULT_GEMINI_REPAIR_DELAY_MS,
      60_000,
    ),
    dryRunCount: parsePositiveInteger(
      env.MEDIA_DRY_RUN_COUNT,
      "MEDIA_DRY_RUN_COUNT",
      DEFAULT_DRY_RUN_COUNT,
      5,
    ),
    dryRunIntervalMs: parseNonNegativeInteger(
      env.MEDIA_DRY_RUN_INTERVAL_MS,
      "MEDIA_DRY_RUN_INTERVAL_MS",
      DEFAULT_DRY_RUN_INTERVAL_MS,
      60_000,
    ),
  });
}
