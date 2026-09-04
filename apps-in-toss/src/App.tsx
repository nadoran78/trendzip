import { useCallback, useEffect, useState } from 'react';
import { GenerationSelector, ViewTabs } from './components/trend-navigation';
import { FeedScreen } from './screens/feed-screen';
import { KeywordDetailScreen } from './screens/keyword-detail-screen';
import { RankingScreen } from './screens/ranking-screen';
import { VideoPlayerScreen } from './screens/video-player-screen';
import type { FeedVideo, Generation } from './lib/trend-types';
import './App.css';

type ContentRoute =
  | { screen: 'feed'; generation: Generation }
  | { screen: 'ranking'; generation: Generation }
  | { screen: 'keyword'; generation: Generation; keywordId: number };

type PlayerRoute = {
  screen: 'player';
  video: FeedVideo;
  returnTo: ContentRoute;
};

type AppRoute = ContentRoute | PlayerRoute;

function App() {
  const [route, setRoute] = useState<AppRoute>(readRouteFromLocation);

  useEffect(() => {
    if (!isAppRoute(window.history.state)) {
      replaceRouteInHistory(readRouteFromLocation());
    }

    const handlePopState = () => {
      setRoute(readRouteFromLocation());
      window.scrollTo({ top: 0, behavior: 'auto' });
    };

    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const navigate = useCallback((nextRoute: AppRoute) => {
    window.history.pushState(nextRoute, '', toRouteHash(nextRoute));
    setRoute(nextRoute);
    window.scrollTo({ top: 0, behavior: 'auto' });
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
        <VideoPlayerScreen video={route.video} onClose={() => window.history.back()} />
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

function readRouteFromLocation(): AppRoute {
  if (isAppRoute(window.history.state)) {
    return window.history.state;
  }

  const [screen, identifier, generation] = window.location.hash.slice(1).split('/');
  const parsedGeneration = parseGeneration(generation);

  if (screen === 'ranking') {
    return { screen: 'ranking', generation: parsedGeneration };
  }

  if (screen === 'keyword') {
    const keywordId = Number(identifier);
    if (Number.isSafeInteger(keywordId) && keywordId > 0) {
      return { screen: 'keyword', keywordId, generation: parsedGeneration };
    }
  }

  return { screen: 'feed', generation: parsedGeneration };
}

function toRouteHash(route: AppRoute): string {
  if (route.screen === 'keyword') {
    return `#keyword/${route.keywordId}/${route.generation.toLowerCase()}`;
  }

  if (route.screen === 'ranking') {
    return `#ranking/${route.generation.toLowerCase()}`;
  }

  if (route.screen === 'player') {
    return '#player';
  }

  return `#feed/${route.generation.toLowerCase()}`;
}

function replaceRouteInHistory(route: AppRoute): void {
  window.history.replaceState(route, '', toRouteHash(route));
}

function parseGeneration(value: string | undefined): Generation {
  return value === 'twenty' ? 'TWENTY' : 'TEEN';
}

function isAppRoute(value: unknown): value is AppRoute {
  if (!value || typeof value !== 'object') return false;

  const route = value as {
    screen?: unknown;
    generation?: unknown;
    keywordId?: unknown;
    video?: unknown;
    returnTo?: unknown;
  };

  if (route.screen === 'player') {
    return isFeedVideo(route.video) && isContentRoute(route.returnTo);
  }

  if (!isGeneration(route.generation)) return false;

  if (route.screen === 'feed' || route.screen === 'ranking') return true;
  if (route.screen === 'keyword') {
    return isPositiveInteger(route.keywordId);
  }

  return false;
}

function isContentRoute(value: unknown): value is ContentRoute {
  if (!value || typeof value !== 'object') return false;

  const route = value as {
    screen?: unknown;
    generation?: unknown;
    keywordId?: unknown;
  };
  if (!isGeneration(route.generation)) return false;
  if (route.screen === 'feed' || route.screen === 'ranking') return true;

  return (
    route.screen === 'keyword' &&
    isPositiveInteger(route.keywordId)
  );
}

function isGeneration(value: unknown): value is Generation {
  return value === 'TEEN' || value === 'TWENTY';
}

function isPositiveInteger(value: unknown): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value > 0;
}

function isFeedVideo(value: unknown): value is FeedVideo {
  if (!value || typeof value !== 'object') return false;

  const video = value as Partial<FeedVideo>;
  return (
    typeof video.videoId === 'string' &&
    typeof video.title === 'string' &&
    typeof video.channelName === 'string' &&
    typeof video.keyword === 'string' &&
    Number.isSafeInteger(video.keywordId)
  );
}

export default App;
