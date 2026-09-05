import { useCallback, useEffect, useRef, useState } from 'react';
import { GenerationSelector, ViewTabs } from './components/trend-navigation';
import {
  createRouteHistoryEntry,
  isRouteHistoryEntry,
  readRouteHistoryEntry,
  toRouteHash,
  type AppRoute,
} from './lib/route-history';
import { scheduleScrollRestoration } from './lib/scroll-restoration';
import { FeedScreen } from './screens/feed-screen';
import { KeywordDetailScreen } from './screens/keyword-detail-screen';
import { RankingScreen } from './screens/ranking-screen';
import { VideoPlayerScreen } from './screens/video-player-screen';
import type { FeedVideo, Generation } from './lib/trend-types';
import './App.css';

function App() {
  const [route, setRoute] = useState<AppRoute>(() => readCurrentHistoryEntry().route);
  const pendingScrollYRef = useRef<number | null>(null);

  useEffect(() => {
    const currentEntry = readCurrentHistoryEntry();
    if (!isRouteHistoryEntry(window.history.state)) {
      replaceRouteInHistory(currentEntry.route, currentEntry.scrollY);
    }

    const previousScrollRestoration = window.history.scrollRestoration;
    window.history.scrollRestoration = 'manual';

    const handlePopState = (event: PopStateEvent) => {
      const entry = readRouteHistoryEntry(event.state, window.location.hash);
      pendingScrollYRef.current = entry.scrollY;
      setRoute(entry.route);
    };

    window.addEventListener('popstate', handlePopState);
    return () => {
      window.removeEventListener('popstate', handlePopState);
      window.history.scrollRestoration = previousScrollRestoration;
    };
  }, []);

  useEffect(() => {
    const pendingScrollY = pendingScrollYRef.current;
    if (pendingScrollY === null) return;

    pendingScrollYRef.current = null;
    return scheduleScrollRestoration(pendingScrollY);
  }, [route]);

  const navigate = useCallback((nextRoute: AppRoute) => {
    replaceRouteInHistory(route, window.scrollY);
    pushRouteToHistory(nextRoute, 0);
    pendingScrollYRef.current = 0;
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

  if (route.screen === 'player') {
    return (
      <main className="canvas trend-app">
        <VideoPlayerScreen video={route.video} onClose={closePlayer} />
      </main>
    );
  }

  return (
    <main className="canvas trend-app">
      <div className="trend-app-shell">
        <header className="trend-app-intro">
          <p className="service-name">MZ 따라잡기</p>
          <p>유튜브에서 읽는 세대별 관심사</p>
        </header>

        <GenerationSelector
          generation={route.generation}
          onChange={navigateToGeneration}
        />
        <ViewTabs
          active={route.screen === 'feed' ? 'feed' : 'ranking'}
          onChange={(view) => navigate({ screen: view, generation: route.generation })}
        />

        {route.screen === 'feed' ? (
          <FeedScreen
            generation={route.generation}
            onOpenVideo={openVideo}
            onOpenKeyword={openKeyword}
          />
        ) : null}
        {route.screen === 'ranking' ? (
          <RankingScreen generation={route.generation} onOpenKeyword={openKeyword} />
        ) : null}
        {route.screen === 'keyword' ? (
          <KeywordDetailScreen
            keywordId={route.keywordId}
            generation={route.generation}
            onBack={() => navigate({ screen: 'ranking', generation: route.generation })}
            onOpenVideo={openVideo}
            onOpenKeyword={openKeyword}
          />
        ) : null}
      </div>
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
