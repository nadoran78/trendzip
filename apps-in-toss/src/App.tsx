import { useCallback, useEffect, useRef, useState } from 'react';
import { GenerationSelector, ViewTabs } from './components/trend-navigation';
import {
  createRouteHistoryEntry,
  isRouteHistoryEntry,
  readRouteHistoryEntry,
  toRouteHash,
  type AppRoute,
} from './lib/route-history';
import { readScrollY } from './lib/scroll-position';
import {
  schedulePlayerReturnScrollRestoration,
  scheduleScrollRestoration,
} from './lib/scroll-restoration';
import {
  getFeedAdSdkStatus,
  initializeFeedAds,
  type FeedAdSdkStatus,
} from './lib/toss-ads';
import { FeedScreen } from './screens/feed-screen';
import { KeywordDetailScreen } from './screens/keyword-detail-screen';
import { RankingScreen } from './screens/ranking-screen';
import { VideoPlayerScreen } from './screens/video-player-screen';
import type { FeedVideo, Generation } from './lib/trend-types';
import './App.css';

type PendingScrollRestoration = {
  afterPlayerClose: boolean;
  scrollY: number;
};

function App() {
  const [route, setRoute] = useState<AppRoute>(() => readCurrentHistoryEntry().route);
  const [adSdkStatus, setAdSdkStatus] = useState<FeedAdSdkStatus>(getFeedAdSdkStatus);
  const pendingScrollRestorationRef = useRef<PendingScrollRestoration | null>(null);
  const routeRef = useRef(route);

  useEffect(() => {
    routeRef.current = route;
  }, [route]);

  useEffect(() => {
    let mounted = true;

    void initializeFeedAds().then((status) => {
      if (mounted) setAdSdkStatus(status);
    });

    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    const currentEntry = readCurrentHistoryEntry();
    if (!isRouteHistoryEntry(window.history.state)) {
      replaceRouteInHistory(currentEntry.route, currentEntry.scrollY);
    }

    const previousScrollRestoration = window.history.scrollRestoration;
    window.history.scrollRestoration = 'manual';

    const handlePopState = (event: PopStateEvent) => {
      const entry = readRouteHistoryEntry(event.state, window.location.hash);
      pendingScrollRestorationRef.current = {
        afterPlayerClose: routeRef.current.screen === 'player',
        scrollY: entry.scrollY,
      };
      setRoute(entry.route);
    };

    window.addEventListener('popstate', handlePopState);
    return () => {
      window.removeEventListener('popstate', handlePopState);
      window.history.scrollRestoration = previousScrollRestoration;
    };
  }, []);

  useEffect(() => {
    const pendingRestoration = pendingScrollRestorationRef.current;
    if (pendingRestoration === null) return;

    pendingScrollRestorationRef.current = null;
    if (pendingRestoration.afterPlayerClose) {
      return schedulePlayerReturnScrollRestoration(pendingRestoration.scrollY);
    }

    return scheduleScrollRestoration(pendingRestoration.scrollY);
  }, [route]);

  const navigate = useCallback((nextRoute: AppRoute) => {
    replaceRouteInHistory(route, readScrollY());
    pushRouteToHistory(nextRoute, 0);
    pendingScrollRestorationRef.current =
      nextRoute.screen === 'player'
        ? null
        : { afterPlayerClose: false, scrollY: 0 };
    setRoute(nextRoute);
  }, [route]);

  const closePlayer = useCallback(() => {
    window.history.back();
  }, []);

  const contentRoute = route.screen === 'player' ? route.returnTo : route;
  const navigateToGeneration = (generation: Generation) => {
    navigate({ ...contentRoute, generation });
  };
  const openKeyword = (keywordId: number) => {
    navigate({
      screen: 'keyword',
      generation: contentRoute.generation,
      keywordId,
    });
  };
  const openVideo = (video: FeedVideo) => {
    navigate({ screen: 'player', video, returnTo: contentRoute });
  };

  return (
    <main className="canvas trend-app">
      <div className="trend-app-shell" inert={route.screen === 'player' || undefined}>
        <header className="trend-app-intro">
          <p className="service-name">MZ 따라잡기</p>
          <p>유튜브에서 읽는 세대별 관심사</p>
        </header>

        <GenerationSelector
          generation={contentRoute.generation}
          onChange={navigateToGeneration}
        />
        <ViewTabs
          active={contentRoute.screen === 'feed' ? 'feed' : 'ranking'}
          onChange={(view) => navigate({ screen: view, generation: contentRoute.generation })}
        />

        {contentRoute.screen === 'feed' ? (
          <FeedScreen
            adSdkStatus={adSdkStatus}
            generation={contentRoute.generation}
            onOpenVideo={openVideo}
            onOpenKeyword={openKeyword}
          />
        ) : null}
        {contentRoute.screen === 'ranking' ? (
          <RankingScreen generation={contentRoute.generation} onOpenKeyword={openKeyword} />
        ) : null}
        {contentRoute.screen === 'keyword' ? (
          <KeywordDetailScreen
            keywordId={contentRoute.keywordId}
            generation={contentRoute.generation}
            onBack={() => navigate({ screen: 'ranking', generation: contentRoute.generation })}
            onOpenVideo={openVideo}
            onOpenKeyword={openKeyword}
          />
        ) : null}
      </div>
      {route.screen === 'player' ? (
        <div className="player-overlay">
          <VideoPlayerScreen video={route.video} onClose={closePlayer} />
        </div>
      ) : null}
    </main>
  );
}

function readCurrentHistoryEntry() {
  return readRouteHistoryEntry(window.history.state, window.location.hash);
}

function replaceRouteInHistory(route: AppRoute, scrollY: number): void {
  window.history.replaceState(
    createRouteHistoryEntry(route, scrollY),
    '',
    toRouteHash(route),
  );
}

function pushRouteToHistory(route: AppRoute, scrollY: number): void {
  window.history.pushState(
    createRouteHistoryEntry(route, scrollY),
    '',
    toRouteHash(route),
  );
}

export default App;
