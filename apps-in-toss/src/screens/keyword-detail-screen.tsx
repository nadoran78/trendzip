import { useCallback, useState } from 'react';
import { ChevronLeft } from '../components/icons';
import { TrendEmptyState, TrendErrorState, TrendLoadingState } from '../components/trend-states';
import { TrendVideoCard } from '../components/trend-video-card';
import { useTrendQuery } from '../hooks/use-trend-query';
import { findNearestGraphPointIndex } from '../lib/trend-graph-interaction';
import { getTrendApiClient } from '../lib/trend-api';
import type {
  FeedVideo,
  Generation,
  KeywordExplainResponse,
  KeywordSummary,
  TrendGraphPoint,
} from '../lib/trend-types';

const GRAPH_VIEWBOX_MIN_X = -4;
const GRAPH_VIEWBOX_WIDTH = 108;
const GRAPH_VIEWBOX_HEIGHT = 88;

type KeywordDetailScreenProps = {
  keywordId: number;
  generation: Generation;
  onBack: () => void;
  onOpenVideo: (video: FeedVideo) => void;
  onOpenKeyword: (keywordId: number) => void;
};

export function KeywordDetailScreen({
  keywordId,
  generation,
  onBack,
  onOpenVideo,
  onOpenKeyword,
}: KeywordDetailScreenProps) {
  const load = useCallback(
    (signal: AbortSignal) => getTrendApiClient().getKeywordDetail(keywordId, signal),
    [keywordId],
  );
  const isEmpty = useCallback(
    (data: KeywordExplainResponse) => !data.keyword,
    [],
  );
  const { status, data, message, retry } = useTrendQuery({
    key: `keyword:${keywordId}`,
    load,
    isEmpty,
  });

  if (status === 'loading') return <TrendLoadingState />;
  if (status === 'error') {
    return (
      <TrendErrorState
        title="키워드 설명을 불러오지 못했어요"
        description={message ?? '잠시 후 다시 시도해 주세요.'}
        onRetry={retry}
      />
    );
  }
  if (status === 'empty' || !data) {
    return (
      <TrendEmptyState
        title="키워드 정보를 찾을 수 없어요"
        description="랭킹 목록에서 다른 키워드를 선택해 주세요."
      />
    );
  }

  return (
    <section className="screen-content keyword-detail" aria-labelledby="keyword-heading">
      <button className="back-button" type="button" onClick={onBack}>
        <ChevronLeft size={18} />
        랭킹으로
      </button>

      <div className="keyword-hero">
        <p className="eyebrow">TRENDING KEYWORD</p>
        <h1 id="keyword-heading">#{data.keyword}</h1>
        <div className="keyword-hero-meta">
          {data.category ? <span>{data.category}</span> : null}
          <strong>{getGenerationLabel(data.generation ?? generation)} {data.rank ?? '-'}위</strong>
        </div>
      </div>

      <section className="detail-section" aria-labelledby="why-heading">
        <h2 id="why-heading">왜 주목받고 있을까?</h2>
        <p className="keyword-explain">
          {data.explain ?? '설명을 준비하고 있습니다. 관련 영상에서 맥락을 먼저 확인해 보세요.'}
        </p>
      </section>

      <section className="detail-section" aria-labelledby="history-heading">
        <h2 id="history-heading">최근 순위 흐름</h2>
        <TrendGraph points={data.trendGraph} />
      </section>

      <section className="detail-section" aria-labelledby="related-videos-heading">
        <h2 id="related-videos-heading">관련 영상</h2>
        {data.relatedVideos.length > 0 ? (
          <div className="related-video-list">
            {data.relatedVideos.map((video) => (
              <TrendVideoCard
                key={`${video.videoId}-${video.keywordId}`}
                video={video}
                compact
                onOpen={onOpenVideo}
                onOpenKeyword={onOpenKeyword}
              />
            ))}
          </div>
        ) : (
          <p className="section-empty">관련 영상을 준비하고 있습니다.</p>
        )}
      </section>

      <section className="detail-section" aria-labelledby="related-keywords-heading">
        <h2 id="related-keywords-heading">함께 보는 키워드</h2>
        {data.relatedKeywords.length > 0 ? (
          <div className="related-keyword-list">
            {data.relatedKeywords.map((keyword) => (
              <RelatedKeywordButton
                key={keyword.id}
                keyword={keyword}
                onOpen={() => onOpenKeyword(keyword.id)}
              />
            ))}
          </div>
        ) : (
          <p className="section-empty">연관 키워드를 준비하고 있습니다.</p>
        )}
      </section>
    </section>
  );
}

function RelatedKeywordButton({
  keyword,
  onOpen,
}: {
  keyword: KeywordSummary;
  onOpen: () => void;
}) {
  return (
    <button className="related-keyword" type="button" onClick={onOpen}>
      <span>#{keyword.word}</span>
      {keyword.rank !== null ? <small>{keyword.rank}위</small> : null}
    </button>
  );
}

function TrendGraph({ points }: { points: TrendGraphPoint[] }) {
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const [isKeyboardActive, setIsKeyboardActive] = useState(false);
  const rankedPoints = points.filter(
    (point): point is TrendGraphPoint & { rank: number } => point.rank !== null,
  );

  if (rankedPoints.length === 0) {
    return <p className="section-empty">순위 흐름을 수집하고 있습니다.</p>;
  }

  const ranks = rankedPoints.map((point) => point.rank);
  const minRank = Math.min(...ranks);
  const maxRank = Math.max(...ranks);
  const horizontalGap = rankedPoints.length === 1 ? 0 : 100 / (rankedPoints.length - 1);
  const graphPoints = rankedPoints.map((point, index) => {
    const normalizedRank = maxRank === minRank ? 0.5 : (point.rank - minRank) / (maxRank - minRank);
    return { x: index * horizontalGap, y: 14 + normalizedRank * 58, point };
  });
  const polylinePoints = graphPoints.map(({ x, y }) => `${x},${y}`).join(' ');
  const activePoint = activeIndex === null ? null : (graphPoints[activeIndex] ?? null);

  const selectNearestPoint = (clientX: number, svg: SVGSVGElement) => {
    const { left, width } = svg.getBoundingClientRect();
    if (width <= 0) return;

    const graphX =
      GRAPH_VIEWBOX_MIN_X + ((clientX - left) / width) * GRAPH_VIEWBOX_WIDTH;
    const nearestIndex = findNearestGraphPointIndex(graphPoints, graphX);
    if (nearestIndex !== null) {
      setActiveIndex(nearestIndex);
    }
  };

  const moveActivePoint = (nextIndex: number) => {
    setIsKeyboardActive(true);
    setActiveIndex(Math.min(Math.max(nextIndex, 0), graphPoints.length - 1));
  };

  return (
    <div className="trend-graph">
      <div className="trend-graph-chart">
        <svg
          viewBox={`${GRAPH_VIEWBOX_MIN_X} 0 ${GRAPH_VIEWBOX_WIDTH} ${GRAPH_VIEWBOX_HEIGHT}`}
          preserveAspectRatio="none"
          role="img"
          aria-label="최근 순위 흐름"
          aria-describedby="trend-graph-active-point"
          tabIndex={0}
          onBlur={() => {
            setIsKeyboardActive(false);
            setActiveIndex(null);
          }}
          onFocus={() => {
            setIsKeyboardActive(true);
            setActiveIndex((current) => current ?? graphPoints.length - 1);
          }}
          onKeyDown={(event) => {
            if (event.key === 'ArrowLeft') {
              event.preventDefault();
              moveActivePoint(activeIndex === null ? graphPoints.length - 1 : activeIndex - 1);
            } else if (event.key === 'ArrowRight') {
              event.preventDefault();
              moveActivePoint(activeIndex === null ? 0 : activeIndex + 1);
            } else if (event.key === 'Home') {
              event.preventDefault();
              moveActivePoint(0);
            } else if (event.key === 'End') {
              event.preventDefault();
              moveActivePoint(graphPoints.length - 1);
            } else if (event.key === 'Escape') {
              event.preventDefault();
              setIsKeyboardActive(false);
              setActiveIndex(null);
            }
          }}
          onPointerLeave={(event) => {
            if (event.pointerType === 'mouse' && !isKeyboardActive) {
              setActiveIndex(null);
            }
          }}
          onPointerMove={(event) => {
            if (event.pointerType !== 'mouse') return;

            setIsKeyboardActive(false);
            selectNearestPoint(event.clientX, event.currentTarget);
          }}
          onClick={(event) => {
            setIsKeyboardActive(false);
            selectNearestPoint(event.clientX, event.currentTarget);
          }}
        >
          <line className="trend-graph-grid-line" x1="0" x2="100" y1="14" y2="14" />
          <line className="trend-graph-grid-line" x1="0" x2="100" y1="43" y2="43" />
          <line className="trend-graph-grid-line" x1="0" x2="100" y1="72" y2="72" />
          <polyline points={polylinePoints} />
          {graphPoints.map(({ x, y }, index) => (
            <TrendGraphMarker key={rankedPoints[index].period} x={x} y={y} />
          ))}
        </svg>
        {activePoint ? <TrendGraphTooltip point={activePoint} /> : null}
      </div>
      <p id="trend-graph-active-point" className="visually-hidden" aria-live="polite">
        {activePoint
          ? `${formatTooltipPeriod(activePoint.point.period)}, ${activePoint.point.rank}위`
          : '그래프를 누르거나 포커스한 뒤 방향키로 날짜별 순위를 확인할 수 있습니다.'}
      </p>
    </div>
  );
}

function TrendGraphMarker({ x, y }: { x: number; y: number }) {
  const markerEndX = x + 0.01;

  return (
    <g>
      <line
        className="trend-graph-marker-outline"
        x1={x}
        x2={markerEndX}
        y1={y}
        y2={y}
      />
      <line
        className="trend-graph-marker-core"
        x1={x}
        x2={markerEndX}
        y1={y}
        y2={y}
      />
    </g>
  );
}

function TrendGraphTooltip({
  point,
}: {
  point: { x: number; y: number; point: TrendGraphPoint & { rank: number } };
}) {
  const horizontalPosition = ((point.x - GRAPH_VIEWBOX_MIN_X) / GRAPH_VIEWBOX_WIDTH) * 100;
  const verticalPosition = (point.y / GRAPH_VIEWBOX_HEIGHT) * 100;
  const horizontalAlignment = point.x < 20 ? 'start' : point.x > 80 ? 'end' : 'center';
  const verticalAlignment = point.y < 32 ? 'below' : 'above';

  return (
    <div
      className={`trend-graph-tooltip is-${horizontalAlignment} is-${verticalAlignment}`}
      style={{ left: `${horizontalPosition}%`, top: `${verticalPosition}%` }}
    >
      <strong>{point.point.rank}위</strong>
      <span>{formatTooltipPeriod(point.point.period)}</span>
    </div>
  );
}

function getGenerationLabel(generation: Generation): string {
  return generation === 'TEEN' ? '10대' : '20대';
}

function formatTooltipPeriod(period: string): string {
  const date = new Date(period);

  if (Number.isNaN(date.getTime())) {
    return period;
  }

  return new Intl.DateTimeFormat('ko-KR', {
    year: 'numeric',
    month: 'numeric',
    day: 'numeric',
  }).format(date);
}
