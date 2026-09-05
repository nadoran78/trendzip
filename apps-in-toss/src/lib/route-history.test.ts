import { describe, expect, it } from 'vitest';

import {
  createRouteHistoryEntry,
  isRouteHistoryEntry,
  readRouteHistoryEntry,
  toRouteHash,
  type AppRoute,
} from './route-history';

const FEED_ROUTE: AppRoute = { screen: 'feed', generation: 'TEEN' };

describe('route history', () => {
  it('stores a valid route with its non-negative scroll position', () => {
    expect(createRouteHistoryEntry(FEED_ROUTE, 286.5)).toEqual({
      route: FEED_ROUTE,
      scrollY: 286.5,
    });
    expect(createRouteHistoryEntry(FEED_ROUTE, -1)).toEqual({
      route: FEED_ROUTE,
      scrollY: 0,
    });
  });

  it('reads the current history entry format', () => {
    const entry = createRouteHistoryEntry(
      { screen: 'keyword', generation: 'TWENTY', keywordId: 12 },
      438,
    );

    expect(isRouteHistoryEntry(entry)).toBe(true);
    expect(readRouteHistoryEntry(entry, '#feed/teen')).toEqual(entry);
  });

  it('accepts a legacy route state and falls back to the URL hash', () => {
    expect(readRouteHistoryEntry(FEED_ROUTE, '#ranking/twenty')).toEqual({
      route: FEED_ROUTE,
      scrollY: 0,
    });
    expect(readRouteHistoryEntry(null, '#keyword/42/twenty')).toEqual({
      route: { screen: 'keyword', generation: 'TWENTY', keywordId: 42 },
      scrollY: 0,
    });
  });

  it('serializes routes to stable hash paths', () => {
    expect(toRouteHash(FEED_ROUTE)).toBe('#feed/teen');
    expect(toRouteHash({ screen: 'ranking', generation: 'TWENTY' })).toBe('#ranking/twenty');
    expect(toRouteHash({ screen: 'keyword', generation: 'TEEN', keywordId: 42 })).toBe(
      '#keyword/42/teen',
    );
  });
});
