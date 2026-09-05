import type { FeedVideo, Generation } from './trend-types';

export type ContentRoute =
  | { screen: 'feed'; generation: Generation }
  | { screen: 'ranking'; generation: Generation }
  | { screen: 'keyword'; generation: Generation; keywordId: number };

export type PlayerRoute = {
  screen: 'player';
  video: FeedVideo;
  returnTo: ContentRoute;
};

export type AppRoute = ContentRoute | PlayerRoute;

export type RouteHistoryEntry = {
  route: AppRoute;
  scrollY: number;
};

export function createRouteHistoryEntry(route: AppRoute, scrollY: number): RouteHistoryEntry {
  return {
    route,
    scrollY: normalizeScrollY(scrollY),
  };
}

export function readRouteHistoryEntry(
  historyState: unknown,
  hash: string,
): RouteHistoryEntry {
  if (isRouteHistoryEntry(historyState)) {
    return historyState;
  }

  if (isAppRoute(historyState)) {
    return createRouteHistoryEntry(historyState, 0);
  }

  return createRouteHistoryEntry(readRouteFromHash(hash), 0);
}

export function isRouteHistoryEntry(value: unknown): value is RouteHistoryEntry {
  if (!value || typeof value !== 'object') return false;

  const entry = value as {
    route?: unknown;
    scrollY?: unknown;
  };

  return isAppRoute(entry.route) && isScrollY(entry.scrollY);
}

export function toRouteHash(route: AppRoute): string {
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

function readRouteFromHash(hash: string): AppRoute {
  const [screen, identifier, generation] = hash.slice(1).split('/');
  const parsedGeneration = parseGeneration(generation);

  if (screen === 'ranking') {
    return { screen: 'ranking', generation: parsedGeneration };
  }

  if (screen === 'keyword') {
    const keywordId = Number(identifier);
    if (isPositiveInteger(keywordId)) {
      return { screen: 'keyword', keywordId, generation: parsedGeneration };
    }
  }

  return { screen: 'feed', generation: parsedGeneration };
}

function normalizeScrollY(value: number): number {
  return isScrollY(value) ? value : 0;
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

  return isContentRoute(route);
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

  return route.screen === 'keyword' && isPositiveInteger(route.keywordId);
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

function isScrollY(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0;
}

function parseGeneration(value: string | undefined): Generation {
  return value === 'twenty' ? 'TWENTY' : 'TEEN';
}
