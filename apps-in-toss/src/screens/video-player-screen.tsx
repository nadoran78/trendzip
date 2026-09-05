import { useCallback, useEffect, useMemo, useState } from 'react';
import { Close } from '../components/icons';
import type { FeedVideo } from '../lib/trend-types';
import { schedulePlayerClose } from './player-close';

const PLAYER_LOAD_TIMEOUT_MS = 10_000;
const YOUTUBE_VIDEO_ID_PATTERN = /^[A-Za-z0-9_-]{11}$/;

type PlayerStatus = 'loading' | 'ready' | 'error';

type VideoPlayerScreenProps = {
  video: FeedVideo;
  onClose: () => void;
};

export function VideoPlayerScreen({ video, onClose }: VideoPlayerScreenProps) {
  const [isClosing, setIsClosing] = useState(false);
  const [retryCount, setRetryCount] = useState(0);
  const embedUrl = useMemo(() => createYoutubeEmbedUrl(video.videoId), [video.videoId]);
  const playerKey = `${video.videoId}:${retryCount}`;
  const [playerState, setPlayerState] = useState<{
    key: string;
    status: PlayerStatus;
  }>({
    key: playerKey,
    status: embedUrl === null ? 'error' : 'loading',
  });
  const status =
    playerState.key === playerKey
      ? playerState.status
      : embedUrl === null
        ? 'error'
        : 'loading';

  useEffect(() => {
    if (status !== 'loading') return;

    const timeoutId = window.setTimeout(
      () => setPlayerState({ key: playerKey, status: 'error' }),
      PLAYER_LOAD_TIMEOUT_MS,
    );
    return () => window.clearTimeout(timeoutId);
  }, [playerKey, status]);

  useEffect(() => {
    if (!isClosing) return;

    return schedulePlayerClose(onClose);
  }, [isClosing, onClose]);

  const close = useCallback(() => {
    setIsClosing(true);
  }, []);

  const retry = () => {
    setRetryCount((count) => count + 1);
  };

  return (
    <section className="screen-content player-screen" aria-labelledby="player-heading">
      <div className="player-heading-row">
        <p className="eyebrow">YOUTUBE PLAYER</p>
        <button
          className="icon-button"
          type="button"
          onClick={close}
          aria-label="영상 닫기"
          disabled={isClosing}
        >
          <Close size={20} />
        </button>
      </div>
      <h1 id="player-heading">{video.title}</h1>
      <p className="player-channel">{video.channelName}</p>

      <div className="video-frame-wrap">
        {embedUrl !== null && status !== 'error' && !isClosing ? (
          <iframe
            key={retryCount}
            className="video-frame"
            src={embedUrl}
            title={video.title}
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
            allowFullScreen
            referrerPolicy="strict-origin-when-cross-origin"
            onLoad={() => setPlayerState({ key: playerKey, status: 'ready' })}
          />
        ) : null}

        {status === 'loading' ? (
          <div className="player-state" role="status">영상을 불러오는 중입니다.</div>
        ) : null}

        {status === 'error' ? (
          <div className="player-state player-state-error" role="alert">
            <p>영상을 불러오지 못했습니다.</p>
            <span>YouTube 재생 허용 여부와 네트워크를 확인한 뒤 다시 시도해 주세요.</span>
            <button type="button" onClick={retry}>다시 시도</button>
          </div>
        ) : null}
      </div>
    </section>
  );
}

function createYoutubeEmbedUrl(videoId: string): string | null {
  if (!YOUTUBE_VIDEO_ID_PATTERN.test(videoId)) {
    return null;
  }

  const url = new URL(`https://www.youtube.com/embed/${videoId}`);
  url.searchParams.set('playsinline', '1');
  url.searchParams.set('rel', '0');

  return url.toString();
}
