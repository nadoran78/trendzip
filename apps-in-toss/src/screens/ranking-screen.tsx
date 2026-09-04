import { useCallback } from 'react';
import { ChevronRight } from '../components/icons';
import { TrendEmptyState, TrendErrorState, TrendLoadingState } from '../components/trend-states';
import { useTrendQuery } from '../hooks/use-trend-query';
import { getTrendApiClient } from '../lib/trend-api';
import type { Generation, KeywordSummary } from '../lib/trend-types';

type RankingScreenProps = {
  generation: Generation;
  onOpenKeyword: (keywordId: number) => void;
};

export function RankingScreen({ generation, onOpenKeyword }: RankingScreenProps) {
  const load = useCallback(
    (signal: AbortSignal) => getTrendApiClient().getKeywords(generation, signal),
    [generation],
  );
  const isEmpty = useCallback(
    (data: { keywords: KeywordSummary[] }) => data.keywords.length === 0,
    [],
  );
  const { status, data, message, retry } = useTrendQuery({
    key: `ranking:${generation}`,
    load,
    isEmpty,
  });

  if (status === 'loading') return <TrendLoadingState />;
  if (status === 'error') {
    return (
      <TrendErrorState
        title="랭킹을 불러오지 못했어요"
        description={message ?? '잠시 후 다시 시도해 주세요.'}
        onRetry={retry}
      />
    );
  }
  if (status === 'empty' || !data) {
    return (
      <TrendEmptyState
        title="아직 랭킹이 없어요"
        description="다음 트렌드 수집 후 다시 확인해 주세요."
      />
    );
  }

  return (
    <section className="screen-content" aria-labelledby="ranking-heading">
      <div className="section-heading">
        <p className="eyebrow">오늘의 키워드</p>
        <h1 id="ranking-heading">{generation === 'TEEN' ? '10대' : '20대'} 관심 랭킹</h1>
        <p>키워드를 누르면 왜 주목받는지와 관련 영상을 볼 수 있어요.</p>
      </div>

      <ol className="ranking-list">
        {data.keywords.map((keyword) => (
          <li key={keyword.id}>
            <button
              className="ranking-row"
              type="button"
              onClick={() => onOpenKeyword(keyword.id)}
            >
              <span className="ranking-number">{keyword.rank ?? '-'}</span>
              <span className="ranking-main">
                <span className="ranking-word">{keyword.word}</span>
                <span className="ranking-meta">
                  {keyword.category ?? '트렌드'}
                  {keyword.trendScore !== null ? ` · ${formatScore(keyword.trendScore)}` : ''}
                </span>
              </span>
              <RankTrendBadge keyword={keyword} />
              <span className="ranking-chevron" aria-hidden="true">
                <ChevronRight size={18} />
              </span>
            </button>
          </li>
        ))}
      </ol>
    </section>
  );
}

function RankTrendBadge({ keyword }: { keyword: KeywordSummary }) {
  if (keyword.rankTrend === 'NEW') {
    return <span className="rank-trend rank-trend-new">NEW</span>;
  }

  if (keyword.rankTrend === 'UP' && keyword.rankDelta !== null) {
    return <span className="rank-trend rank-trend-up">▲ {keyword.rankDelta}</span>;
  }

  if (keyword.rankTrend === 'DOWN' && keyword.rankDelta !== null) {
    return <span className="rank-trend rank-trend-down">▼ {keyword.rankDelta}</span>;
  }

  return <span className="rank-trend rank-trend-same">-</span>;
}

function formatScore(value: number): string {
  if (value >= 10_000) {
    return `${Math.floor(value / 10_000).toLocaleString('ko-KR')}만`;
  }

  return value.toLocaleString('ko-KR');
}
