import { describe, expect, it } from 'vitest';

import { readScrollY } from './scroll-position';

describe('readScrollY', () => {
  it('uses the largest valid value reported by the window or document scroll roots', () => {
    expect(
      readScrollY(
        { scrollY: 0, pageYOffset: 0 },
        {
          scrollingElement: { scrollTop: 468 } as Element,
          documentElement: { scrollTop: 0 } as HTMLElement,
          body: { scrollTop: 0 } as HTMLBodyElement,
        },
      ),
    ).toBe(468);
  });

  it('ignores invalid scroll values', () => {
    expect(
      readScrollY(
        { scrollY: Number.NaN, pageYOffset: -10 },
        {
          scrollingElement: null,
          documentElement: { scrollTop: Number.POSITIVE_INFINITY } as HTMLElement,
          body: { scrollTop: 34 } as HTMLBodyElement,
        },
      ),
    ).toBe(34);
  });
});
