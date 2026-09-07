import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  createFeedBannerController,
  FEED_AD_INSERT_AFTER_VIDEO,
  normalizeFeedAdGroupId,
  shouldInsertFeedAd,
} from './toss-ads';

describe('feed banner ads', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('normalizes the public ad group ID and requires a fifth video', () => {
    expect(normalizeFeedAdGroupId('  feed-image-ad  ')).toBe('feed-image-ad');
    expect(normalizeFeedAdGroupId('   ')).toBeNull();
    expect(shouldInsertFeedAd(FEED_AD_INSERT_AFTER_VIDEO, 'feed-image-ad')).toBe(false);
    expect(shouldInsertFeedAd(FEED_AD_INSERT_AFTER_VIDEO + 1, 'feed-image-ad')).toBe(true);
    expect(shouldInsertFeedAd(FEED_AD_INSERT_AFTER_VIDEO + 1, null)).toBe(false);
  });

  it('does not initialize or reserve space when banner ads are unsupported', async () => {
    const info = vi.spyOn(console, 'info').mockImplementation(() => undefined);
    const client = createClient(false);
    const controller = createFeedBannerController(client, 'feed-image-ad');
    const onUnavailable = vi.fn();

    expect(await controller.initialize()).toBe('unsupported');
    expect(controller.getStatus()).toBe('unsupported');
    expect(client.initialize).not.toHaveBeenCalled();

    const destroy = controller.attach(createTarget(), { onRendered: vi.fn(), onUnavailable });
    expect(client.attachBanner).not.toHaveBeenCalled();
    expect(onUnavailable).toHaveBeenCalledWith('unsupported');
    expect(destroy()).toBeUndefined();
    expect(info).toHaveBeenCalledWith('[Trendzip ads] sdk_unsupported');
    expect(info).toHaveBeenCalledWith('[Trendzip ads] unsupported');
  });

  it('initializes once before any banner attachment and cleans attachments up', async () => {
    const info = vi.spyOn(console, 'info').mockImplementation(() => undefined);
    const client = createClient(true);
    const controller = createFeedBannerController(client, 'feed-image-ad');
    const target = createTarget();

    const beforeReady = controller.attach(target, { onRendered: vi.fn(), onUnavailable: vi.fn() });
    expect(client.attachBanner).not.toHaveBeenCalled();
    beforeReady();

    await Promise.all([controller.initialize(), controller.initialize()]);
    expect(controller.getStatus()).toBe('ready');
    expect(client.initialize).toHaveBeenCalledOnce();
    expect(info).toHaveBeenCalledWith('[Trendzip ads] sdk_initializing');
    expect(info).toHaveBeenCalledWith('[Trendzip ads] sdk_ready');

    const firstDestroy = controller.attach(target, { onRendered: vi.fn(), onUnavailable: vi.fn() });
    const secondDestroy = controller.attach(target, { onRendered: vi.fn(), onUnavailable: vi.fn() });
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
    expect(info).toHaveBeenCalledTimes(5);
    expect(info).toHaveBeenLastCalledWith('[Trendzip ads] attach_started');
  });

  it('reports initialization failure without attaching a banner', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const client = createClient(true, 'failed');
    const controller = createFeedBannerController(client, 'feed-image-ad');
    const onUnavailable = vi.fn();

    expect(await controller.initialize()).toBe('failed');
    controller.attach(createTarget(), { onRendered: vi.fn(), onUnavailable });

    expect(client.attachBanner).not.toHaveBeenCalled();
    expect(onUnavailable).toHaveBeenCalledWith('initialization_failed');
    expect(warn).toHaveBeenCalledWith('[Trendzip ads] initialization_failed', { errorName: 'Error' });
  });

  it('distinguishes no fill from a banner rendering failure', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const client = createClient(true);
    const controller = createFeedBannerController(client, 'feed-image-ad');
    const onUnavailable = vi.fn();

    await controller.initialize();
    controller.attach(createTarget(), { onRendered: vi.fn(), onUnavailable });
    client.lastCallbacks?.onNoFill?.();
    client.lastCallbacks?.onAdFailedToRender?.();

    expect(onUnavailable).toHaveBeenNthCalledWith(1, 'no_fill');
    expect(onUnavailable).toHaveBeenNthCalledWith(2, 'render_failed');
    expect(warn).toHaveBeenNthCalledWith(1, '[Trendzip ads] no_fill');
    expect(warn).toHaveBeenNthCalledWith(2, '[Trendzip ads] render_failed');
  });

  it('records a rendered banner after attachment', async () => {
    const info = vi.spyOn(console, 'info').mockImplementation(() => undefined);
    const client = createClient(true);
    const controller = createFeedBannerController(client, 'feed-image-ad');
    const onRendered = vi.fn();

    await controller.initialize();
    controller.attach(createTarget(), { onRendered, onUnavailable: vi.fn() });
    client.lastCallbacks?.onAdRendered?.();

    expect(onRendered).toHaveBeenCalledOnce();
    expect(info).toHaveBeenLastCalledWith('[Trendzip ads] rendered');
  });
});

function createClient(supported: boolean, initialization: 'ready' | 'failed' = 'ready') {
  const destroy = vi.fn();
  let lastCallbacks: {
    onAdFailedToRender?: () => void;
    onAdRendered?: () => void;
    onNoFill?: () => void;
  } | undefined;
  const attachBanner = vi.fn((_, __, options) => {
    lastCallbacks = options.callbacks;
    return { destroy };
  });
  const initialize = vi.fn(({ callbacks }) => {
    if (initialization === 'ready') callbacks.onInitialized();
    else callbacks.onInitializationFailed(new Error('Ads are unavailable'));
  });

  return {
    attachBanner,
    destroy,
    initialize,
    isSupported: () => supported,
    get lastCallbacks() {
      return lastCallbacks;
    },
  };
}

function createTarget(): HTMLElement {
  return {} as HTMLElement;
}
