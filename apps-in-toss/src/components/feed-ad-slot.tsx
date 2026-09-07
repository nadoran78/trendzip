import { useEffect, useRef, useState } from 'react';
import { attachFeedAd } from '../lib/toss-ads';

export function FeedAdSlot() {
  const targetRef = useRef<HTMLDivElement>(null);
  const [isAvailable, setIsAvailable] = useState(true);
  const [isRendered, setIsRendered] = useState(false);

  useEffect(() => {
    const target = targetRef.current;
    if (!isAvailable || target === null) return;

    let mounted = true;
    const destroy = attachFeedAd(target, {
      onRendered: () => {
        if (mounted) setIsRendered(true);
      },
      onUnavailable: () => {
        if (mounted) setIsAvailable(false);
      },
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
