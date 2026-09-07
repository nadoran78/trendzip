import { useEffect, useRef, useState } from 'react';
import { attachFeedAd, canRenderFeedAd } from '../lib/toss-ads';

type FeedAdSlotProps = {
  videoCount: number;
};

export function FeedAdSlot({ videoCount }: FeedAdSlotProps) {
  const targetRef = useRef<HTMLDivElement>(null);
  const [isAvailable, setIsAvailable] = useState(() => canRenderFeedAd(videoCount));
  const [isRendered, setIsRendered] = useState(false);

  useEffect(() => {
    const target = targetRef.current;
    if (!isAvailable || target === null) return;

    let mounted = true;
    let destroy: () => void = () => {};

    void attachFeedAd(target, {
      onRendered: () => {
        if (mounted) setIsRendered(true);
      },
      onUnavailable: () => {
        if (mounted) setIsAvailable(false);
      },
    }).then((cleanup) => {
      if (mounted) destroy = cleanup;
      else cleanup();
    });

    return () => {
      mounted = false;
      destroy();
    };
  }, [isAvailable]);

  if (!isAvailable) return null;

  return (
    <aside
      aria-label="광고"
      className={`feed-ad-slot${isRendered ? ' is-rendered' : ''}`}
    >
      <div ref={targetRef} />
    </aside>
  );
}
