import { describe, expect, it, vi } from 'vitest';
import { createTrendApiClient, getTrendApiErrorMessage, TrendApiError } from './trend-api';

describe('createTrendApiClient', () => {
  it('Worker BFF로만 피드 요청을 보내고 Access 자격증명을 포함하지 않는다', async () => {
    const fetchImpl = vi.fn().mockResolvedValue(
      jsonResponse({
        success: true,
        data: { generation: 'TEEN', videos: [] },
        error: null,
      }),
    );
    const client = createTrendApiClient({
      baseUrl: 'https://app-api-trendzip.nadoran.com',
      fetchImpl,
    });

    await client.getFeed('TEEN');

    expect(fetchImpl).toHaveBeenCalledOnce();
    const [url, init] = fetchImpl.mock.calls[0] as [URL, RequestInit];
    expect(url.toString()).toBe(
      'https://app-api-trendzip.nadoran.com/api/feed?generation=TEEN',
    );
    expect(init.credentials).toBe('omit');
    expect(init.headers).toEqual({ Accept: 'application/json' });
  });

  it('BFF 오류 wrapper를 HTTP 오류로 변환한다', async () => {
    const client = createTrendApiClient({
      baseUrl: 'https://app-api-trendzip.nadoran.com',
      fetchImpl: vi.fn().mockResolvedValue(
        jsonResponse(
          {
            success: false,
            data: null,
            error: { code: 'UPSTREAM_UNAVAILABLE', message: '원본 오류' },
          },
          502,
        ),
      ),
    });

    await expect(client.getKeywords('TWENTY')).rejects.toMatchObject({
      kind: 'http',
      status: 502,
      code: 'UPSTREAM_UNAVAILABLE',
    });
  });

  it('키워드 상세 ID가 양의 정수가 아니면 요청하지 않는다', async () => {
    const fetchImpl = vi.fn();
    const client = createTrendApiClient({
      baseUrl: 'https://app-api-trendzip.nadoran.com',
      fetchImpl,
    });

    expect(() => client.getKeywordDetail(0)).toThrow(TrendApiError);
    expect(fetchImpl).not.toHaveBeenCalled();
  });
});

describe('getTrendApiErrorMessage', () => {
  it('상세 오류를 사용자용 문구로 변환한다', () => {
    expect(
      getTrendApiErrorMessage(new TrendApiError('missing', 'http', 404)),
    ).toBe('요청한 트렌드 정보를 찾을 수 없습니다.');
  });
});

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}
