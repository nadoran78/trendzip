import type {
  ApiResponse,
  FeedResponse,
  Generation,
  KeywordExplainResponse,
  KeywordListResponse,
} from './trend-types';

const DEFAULT_TIMEOUT_MS = 8_000;

type FetchLike = (input: RequestInfo | URL, init?: RequestInit) => Promise<Response>;

type TrendApiClientOptions = {
  baseUrl: string;
  fetchImpl?: FetchLike;
  timeoutMs?: number;
};

export type TrendApiErrorKind =
  | 'configuration'
  | 'network'
  | 'timeout'
  | 'http'
  | 'response';

export class TrendApiError extends Error {
  readonly kind: TrendApiErrorKind;
  readonly status: number | undefined;
  readonly code: string | undefined;

  constructor(
    message: string,
    kind: TrendApiErrorKind,
    status?: number,
    code?: string,
  ) {
    super(message);
    this.name = 'TrendApiError';
    this.kind = kind;
    this.status = status;
    this.code = code;
  }
}

export function createTrendApiClient({
  baseUrl,
  fetchImpl = fetch,
  timeoutMs = DEFAULT_TIMEOUT_MS,
}: TrendApiClientOptions) {
  const normalizedBaseUrl = normalizeBaseUrl(baseUrl);

  return {
    getFeed(generation: Generation, signal?: AbortSignal): Promise<FeedResponse> {
      return request<FeedResponse>(
        normalizedBaseUrl,
        fetchImpl,
        timeoutMs,
        '/api/feed',
        { generation },
        signal,
      );
    },
    getKeywords(
      generation: Generation,
      signal?: AbortSignal,
    ): Promise<KeywordListResponse> {
      return request<KeywordListResponse>(
        normalizedBaseUrl,
        fetchImpl,
        timeoutMs,
        '/api/keywords',
        { generation },
        signal,
      );
    },
    getKeywordDetail(
      keywordId: number,
      signal?: AbortSignal,
    ): Promise<KeywordExplainResponse> {
      if (!Number.isSafeInteger(keywordId) || keywordId <= 0) {
        throw new TrendApiError(
          '유효하지 않은 키워드입니다.',
          'configuration',
        );
      }

      return request<KeywordExplainResponse>(
        normalizedBaseUrl,
        fetchImpl,
        timeoutMs,
        `/api/keywords/${keywordId}/explain`,
        undefined,
        signal,
      );
    },
  };
}

export function getTrendApiClient() {
  return createTrendApiClient({
    baseUrl: import.meta.env.VITE_APPINTOSS_BFF_URL ?? '',
  });
}

export function getTrendApiErrorMessage(error: unknown): string {
  if (!(error instanceof TrendApiError)) {
    return '트렌드 데이터를 불러오지 못했습니다. 잠시 후 다시 시도해 주세요.';
  }

  if (error.kind === 'configuration') {
    return '앱 연결 설정을 확인할 수 없습니다. 잠시 후 다시 시도해 주세요.';
  }

  if (error.kind === 'timeout') {
    return '응답이 지연되고 있습니다. 네트워크를 확인한 뒤 다시 시도해 주세요.';
  }

  if (error.status === 404) {
    return '요청한 트렌드 정보를 찾을 수 없습니다.';
  }

  return '트렌드 데이터를 불러오지 못했습니다. 잠시 후 다시 시도해 주세요.';
}

async function request<T>(
  baseUrl: URL,
  fetchImpl: FetchLike,
  timeoutMs: number,
  path: string,
  query: Record<string, string> | undefined,
  externalSignal?: AbortSignal,
): Promise<T> {
  const url = new URL(path, baseUrl);

  Object.entries(query ?? {}).forEach(([key, value]) => {
    url.searchParams.set(key, value);
  });

  const requestController = new AbortController();
  let timedOut = false;
  const timeoutId = globalThis.setTimeout(
    () => {
      timedOut = true;
      requestController.abort();
    },
    timeoutMs,
  );
  const abortFromExternalSignal = () => requestController.abort();

  if (externalSignal?.aborted) {
    requestController.abort();
  } else {
    externalSignal?.addEventListener('abort', abortFromExternalSignal, { once: true });
  }

  try {
    const response = await fetchImpl(url, {
      method: 'GET',
      credentials: 'omit',
      headers: {
        Accept: 'application/json',
      },
      signal: requestController.signal,
    });
    const envelope = await readEnvelope<T>(response);

    if (!response.ok) {
      throw new TrendApiError(
        envelope?.error?.message ?? `요청이 실패했습니다. status=${response.status}`,
        'http',
        response.status,
        envelope?.error?.code,
      );
    }

    if (!envelope || !envelope.success || envelope.data === null) {
      throw new TrendApiError(
        envelope?.error?.message ?? '응답 형식이 올바르지 않습니다.',
        'response',
        response.status,
        envelope?.error?.code,
      );
    }

    return envelope.data;
  } catch (error) {
    if (error instanceof TrendApiError) {
      throw error;
    }

    if (timedOut) {
      throw new TrendApiError('요청 시간이 초과되었습니다.', 'timeout');
    }

    if (externalSignal?.aborted) {
      throw new TrendApiError('요청이 취소되었습니다.', 'network');
    }

    throw new TrendApiError('네트워크 요청에 실패했습니다.', 'network');
  } finally {
    globalThis.clearTimeout(timeoutId);
    externalSignal?.removeEventListener('abort', abortFromExternalSignal);
  }
}

function normalizeBaseUrl(baseUrl: string): URL {
  if (!baseUrl.trim()) {
    throw new TrendApiError(
      'VITE_APPINTOSS_BFF_URL이 설정되지 않았습니다.',
      'configuration',
    );
  }

  try {
    return new URL(baseUrl);
  } catch {
    throw new TrendApiError(
      'VITE_APPINTOSS_BFF_URL이 올바른 URL이 아닙니다.',
      'configuration',
    );
  }
}

async function readEnvelope<T>(response: Response): Promise<ApiResponse<T> | null> {
  const body = await response.text();

  if (!body) {
    return null;
  }

  try {
    return JSON.parse(body) as ApiResponse<T>;
  } catch {
    throw new TrendApiError(
      '응답을 해석할 수 없습니다.',
      'response',
      response.status,
    );
  }
}
