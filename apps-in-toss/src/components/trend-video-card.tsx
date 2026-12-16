import type { FeedVideo } from '../lib/trend-types';

type TrendVideoCardProps = {
  video: FeedVideo;
  onOpen: (video: FeedVideo) => void;
  onOpenKeyword: (keywordId: number) => void;
  compact?: boolean;
};

export function TrendVideoCard({
  video,
  onOpen,
  onOpenKeyword,
  compact = false,
}: TrendVideoCardProps) {
  return (
    <article className={compact ? 'trend-video-card is-compact' : 'trend-video-card'}>
      <button
        className="video-thumbnail-button"
        type="button"
        onClick={() => onOpen(video)}
        aria-label={`${video.title} 재생`}
      >
        {video.thumbnailUrl ? (
          <img src={video.thumbnailUrl} alt="" loading="lazy" />
        ) : (
          <span className="thumbnail-placeholder" aria-hidden="true" />
        )}
        {video.badge ? <span className="video-badge">{video.badge}</span> : null}
        <span className="video-play-mark" aria-hidden="true" />
      </button>

      <div className="video-card-body">
        <button className="video-title-button" type="button" onClick={() => onOpen(video)}>
          {video.title}
        </button>
        <p className="video-channel">{video.channelName}</p>
        <div className="video-meta">
          {video.viewCount !== null ? <span>조회 {formatCount(video.viewCount)}</span> : null}
          {video.durationSeconds !== null ? <span>{formatDuration(video.durationSeconds)}</span> : null}
        </div>
        <button
          className="keyword-chip"
          type="button"
          onClick={() => onOpenKeyword(video.keywordId)}
        >
          #{video.keyword}
        </button>
      </div>
    </article>
  );
}

function formatCount(value: number): string {
  if (value >= 10_000) {
    const tenThousands = Math.floor(value / 10_000);
    return `${tenThousands.toLocaleString('ko-KR')}만`;
  }

  return value.toLocaleString('ko-KR');
}

function formatDuration(value: number): string {
  const hours = Math.floor(value / 3_600);
  const minutes = Math.floor((value % 3_600) / 60);
  const seconds = value % 60;

  if (hours > 0) {
    return `${hours}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
  }

  return `${minutes}:${String(seconds).padStart(2, '0')}`;
}
