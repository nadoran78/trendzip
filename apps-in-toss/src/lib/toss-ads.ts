import { TossAds } from '@apps-in-toss/web-framework';

export const FEED_AD_INSERT_AFTER_VIDEO = 4;

type BannerCallbacks = {
  onAdFailedToRender?: () => void;
  onAdRendered?: () => void;
  onNoFill?: () => void;
};

type TossAdsClient = {
  attachBanner: (
    adGroupId: string,
    target: HTMLElement,
    options: {
      callbacks: BannerCallbacks;
      theme: 'dark';
      tone: 'grey';
      variant: 'card';
    },
  ) => { destroy: () => void };
  initialize: (options: {
    callbacks: {
      onInitializationFailed: (error: Error) => void;
      onInitialized: () => void;
    };
  }) => void;
  isSupported: () => boolean;
};

type FeedBannerHandlers = {
  onRendered: () => void;
  onUnavailable: () => void;
};

export function normalizeFeedAdGroupId(value: string | undefined): string | null {
  const normalized = value?.trim();
  return normalized ? normalized : null;
}

export function shouldInsertFeedAd(videoCount: number, adGroupId: string | null): boolean {
  return videoCount > FEED_AD_INSERT_AFTER_VIDEO && adGroupId !== null;
}

export function createFeedBannerController(
  client: TossAdsClient,
  adGroupId: string | null,
) {
  let initialization: Promise<boolean> | null = null;

  const isAvailable = () => adGroupId !== null && client.isSupported();

  const ensureInitialized = (): Promise<boolean> => {
    if (initialization !== null) return initialization;

    initialization = new Promise((resolve) => {
      client.initialize({
        callbacks: {
          onInitialized: () => resolve(true),
          onInitializationFailed: () => resolve(false),
        },
      });
    });

    return initialization;
  };

  return {
    isAvailable,
    async attach(target: HTMLElement, handlers: FeedBannerHandlers): Promise<() => void> {
      if (!isAvailable()) {
        handlers.onUnavailable();
        return () => undefined;
      }

      const initialized = await ensureInitialized();
      if (!initialized || adGroupId === null) {
        handlers.onUnavailable();
        return () => undefined;
      }

      return client.attachBanner(adGroupId, target, {
        theme: 'dark',
        tone: 'grey',
        variant: 'card',
        callbacks: {
          onAdRendered: handlers.onRendered,
          onNoFill: handlers.onUnavailable,
          onAdFailedToRender: handlers.onUnavailable,
        },
      }).destroy;
    },
  };
}

const feedAdGroupId = normalizeFeedAdGroupId(import.meta.env.VITE_AIT_FEED_AD_GROUP_ID);

const feedBannerController = createFeedBannerController(
  {
    isSupported: () => TossAds.initialize.isSupported() && TossAds.attachBanner.isSupported(),
    initialize: TossAds.initialize,
    attachBanner: TossAds.attachBanner,
  },
  feedAdGroupId,
);

export function canRenderFeedAd(videoCount: number): boolean {
  return shouldInsertFeedAd(videoCount, feedAdGroupId) && feedBannerController.isAvailable();
}

export function attachFeedAd(
  target: HTMLElement,
  handlers: FeedBannerHandlers,
): Promise<() => void> {
  return feedBannerController.attach(target, handlers);
}
