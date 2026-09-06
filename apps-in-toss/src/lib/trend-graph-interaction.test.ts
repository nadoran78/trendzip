import { describe, expect, it } from 'vitest';

import { findNearestGraphPointIndex } from './trend-graph-interaction';

describe('findNearestGraphPointIndex', () => {
  const points = [{ x: 0 }, { x: 25 }, { x: 50 }, { x: 75 }, { x: 100 }];

  it('returns the closest point for the beginning, middle, and end of a graph', () => {
    expect(findNearestGraphPointIndex(points, 3)).toBe(0);
    expect(findNearestGraphPointIndex(points, 48)).toBe(2);
    expect(findNearestGraphPointIndex(points, 96)).toBe(4);
  });

  it('keeps the earlier point when a pointer is exactly between two points', () => {
    expect(findNearestGraphPointIndex(points, 37.5)).toBe(1);
  });

  it('returns null when no usable point can be selected', () => {
    expect(findNearestGraphPointIndex([], 10)).toBeNull();
    expect(findNearestGraphPointIndex(points, Number.NaN)).toBeNull();
  });
});
