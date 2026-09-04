import { useCallback } from 'react';
import { TrendEmptyState, TrendErrorState, TrendLoadingState } from '../components/trend-states';
import { TrendVideoCard } from '../components/trend-video-card';
import { useTrendQuery } from '../hooks/use-trend-query';
import { getTrendApiClient } from '../lib/trend-api';
import type { FeedVideo, Generation } from '../lib/trend-types';

type FeedScreenProps = {
  generation: Generation;
  onOpenVideo: (video: FeedVideo) => void;
  onOpenKeyword: (keywordId: number) => void;
};

export function FeedScreen({
  generation,
  onOpenVideo,
  onOpenKeyword,
}: FeedScreenProps) {
  const load = useCallback(
    (signal: AbortSignal) => getTrendApiClient().getFeed(generation, signal),
    [generation],
  );
  const isEmpty = useCallback((data: { videos: FeedVideo[] }) => data.videos.length === 0, []);
  const { status, data, message, retry } = useTrendQuery({
    key: `feed:${generation}`,
    load,
    isEmpty,
  });

  if (status === 'loading') return <TrendLoadingState />;
  if (status === 'error') {
    return (
      <TrendErrorState
        title="피드를 불러오지 못했어요"
        description={message ?? '잠시 후 다시 시도해 주세요.'}
        onRetry={retry}
      />
    );
  }
  if (status === 'empty' || !data) {
    return (
      <TrendEmptyState
        title="아직 보여드릴 피드가 없어요"
        description="다음 트렌드 수집 후 다시 확인해 주세요."
      />
    );
  }

  return (
    <section className="screen-content" aria-labelledby="feed-heading">
      <div className="section-heading">
        <p className="eyebrow">오늘 많이 본 영상</p>
        <h1 id="feed-heading">{getGenerationLabel(generation)}의 지금</h1>
        <p>영상에서 시작해 키워드의 맥락까지 살펴보세요.</p>
      </div>

      <div className="feed-list">
        {data.videos.map((video) => (
          <TrendVideoCard
            key={`${video.videoId}-${video.keywordId}`}
            video={video}
            onOpen={onOpenVideo}
            onOpenKeyword={onOpenKeyword}
          />
        ))}
      </div>
    </section>
  );
}

function getGenerationLabel(generation: Generation): string {
  return generation === 'TEEN' ? '10대' : '20대';
}
