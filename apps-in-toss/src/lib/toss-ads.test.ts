import { describe, expect, it, vi } from 'vitest';
import {
  createFeedBannerController,
  FEED_AD_INSERT_AFTER_VIDEO,
  normalizeFeedAdGroupId,
  shouldInsertFeedAd,
} from './toss-ads';

describe('feed banner ads', () => {
  it('normalizes the public ad group ID and requires a fifth video', () => {
    expect(normalizeFeedAdGroupId('  feed-image-ad  ')).toBe('feed-image-ad');
    expect(normalizeFeedAdGroupId('   ')).toBeNull();
    expect(shouldInsertFeedAd(FEED_AD_INSERT_AFTER_VIDEO, 'feed-image-ad')).toBe(false);
    expect(shouldInsertFeedAd(FEED_AD_INSERT_AFTER_VIDEO + 1, 'feed-image-ad')).toBe(true);
    expect(shouldInsertFeedAd(FEED_AD_INSERT_AFTER_VIDEO + 1, null)).toBe(false);
  });

  it('does not initialize or reserve space when banner ads are unsupported', async () => {
    const client = createClient(false);
    const controller = createFeedBannerController(client, 'feed-image-ad');
    const onUnavailable = vi.fn();

    const destroy = await controller.attach(createTarget(), {
      onRendered: vi.fn(),
      onUnavailable,
    });

    expect(client.initialize).not.toHaveBeenCalled();
    expect(client.attachBanner).not.toHaveBeenCalled();
    expect(onUnavailable).toHaveBeenCalledOnce();
    expect(destroy()).toBeUndefined();
  });

  it('initializes once, attaches the configured image banner, and cleans it up', async () => {
    const client = createClient(true);
    const controller = createFeedBannerController(client, 'feed-image-ad');
    const onRendered = vi.fn();
    const onUnavailable = vi.fn();
    const target = createTarget();

    const firstDestroy = await controller.attach(target, { onRendered, onUnavailable });
    const secondDestroy = await controller.attach(target, { onRendered, onUnavailable });

    expect(client.initialize).toHaveBeenCalledOnce();
    expect(client.attachBanner).toHaveBeenCalledTimes(2);
    expect(client.attachBanner).toHaveBeenLastCalledWith(
      'feed-image-ad',
      target,
      expect.objectContaining({
        theme: 'dark',
        tone: 'grey',
        variant: 'card',
      }),
    );

    firstDestroy();
    secondDestroy();
    expect(client.destroy).toHaveBeenCalledTimes(2);
  });

  it('removes the slot when the SDK initialization fails', async () => {
    const client = createClient(true, 'failed');
    const controller = createFeedBannerController(client, 'feed-image-ad');
    const onUnavailable = vi.fn();

    await controller.attach(createTarget(), {
      onRendered: vi.fn(),
      onUnavailable,
    });

    expect(client.attachBanner).not.toHaveBeenCalled();
    expect(onUnavailable).toHaveBeenCalledOnce();
  });
});

function createClient(supported: boolean, initialization: 'ready' | 'failed' = 'ready') {
  const destroy = vi.fn();
  const attachBanner = vi.fn(() => ({ destroy }));
  const initialize = vi.fn(({ callbacks }) => {
    if (initialization === 'ready') callbacks.onInitialized();
    else callbacks.onInitializationFailed(new Error('Ads are unavailable'));
  });

  return {
    attachBanner,
    destroy,
    initialize,
    isSupported: () => supported,
  };
}

function createTarget(): HTMLElement {
  return {} as HTMLElement;
}
