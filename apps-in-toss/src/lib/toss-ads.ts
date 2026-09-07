import { TossAds } from '@apps-in-toss/web-framework';

export const FEED_AD_INSERT_AFTER_VIDEO = 4;

export type FeedAdSdkStatus = 'disabled' | 'unsupported' | 'initializing' | 'ready' | 'failed';

export type FeedAdUnavailableReason =
  | 'unsupported'
  | 'sdk_not_ready'
  | 'initialization_failed'
  | 'no_fill'
  | 'render_failed';

type FeedAdDiagnosticEvent =
  | FeedAdUnavailableReason
  | 'sdk_disabled'
  | 'sdk_unsupported'
  | 'sdk_initializing'
  | 'sdk_ready'
  | 'attach_started'
  | 'rendered';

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
  onUnavailable: (reason: FeedAdUnavailableReason) => void;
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
  let status = resolveInitialStatus(client, adGroupId);
  let initialization: Promise<FeedAdSdkStatus> | null = null;

  const initialize = (): Promise<FeedAdSdkStatus> => {
    if (initialization !== null) return initialization;
    if (status !== 'initializing') {
      reportFeedAdDiagnostic(status === 'disabled' ? 'sdk_disabled' : 'sdk_unsupported');
      return Promise.resolve(status);
    }

    initialization = new Promise((resolve) => {
      const complete = (nextStatus: FeedAdSdkStatus) => {
        status = nextStatus;
        resolve(status);
      };

      try {
        reportFeedAdDiagnostic('sdk_initializing');
        client.initialize({
          callbacks: {
            onInitialized: () => {
              reportFeedAdDiagnostic('sdk_ready');
              complete('ready');
            },
            onInitializationFailed: (error) => {
              reportFeedAdDiagnostic('initialization_failed', error);
              complete('failed');
            },
          },
        });
      } catch (error) {
        reportFeedAdDiagnostic('initialization_failed', error);
        complete('failed');
      }
    });

    return initialization;
  };

  const attach = (target: HTMLElement, handlers: FeedBannerHandlers): (() => void) => {
    if (status !== 'ready' || adGroupId === null) {
      const reason = toUnavailableReason(status);
      reportFeedAdDiagnostic(reason);
      handlers.onUnavailable(reason);
      return noop;
    }

    reportFeedAdDiagnostic('attach_started');
    return client.attachBanner(adGroupId, target, {
      theme: 'dark',
      tone: 'grey',
      variant: 'card',
      callbacks: {
        onAdRendered: () => {
          reportFeedAdDiagnostic('rendered');
          handlers.onRendered();
        },
        onNoFill: () => {
          reportFeedAdDiagnostic('no_fill');
          handlers.onUnavailable('no_fill');
        },
        onAdFailedToRender: () => {
          reportFeedAdDiagnostic('render_failed');
          handlers.onUnavailable('render_failed');
        },
      },
    }).destroy;
  };

  return {
    attach,
    getStatus: () => status,
    initialize,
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

export function getFeedAdSdkStatus(): FeedAdSdkStatus {
  return feedBannerController.getStatus();
}

export function initializeFeedAds(): Promise<FeedAdSdkStatus> {
  return feedBannerController.initialize();
}

export function canRenderFeedAd(videoCount: number, sdkStatus: FeedAdSdkStatus): boolean {
  return shouldInsertFeedAd(videoCount, feedAdGroupId) && sdkStatus === 'ready';
}

export function attachFeedAd(target: HTMLElement, handlers: FeedBannerHandlers): () => void {
  return feedBannerController.attach(target, handlers);
}

function resolveInitialStatus(client: TossAdsClient, adGroupId: string | null): FeedAdSdkStatus {
  if (adGroupId === null) return 'disabled';
  return client.isSupported() ? 'initializing' : 'unsupported';
}

function toUnavailableReason(status: FeedAdSdkStatus): FeedAdUnavailableReason {
  if (status === 'unsupported') return 'unsupported';
  if (status === 'failed') return 'initialization_failed';
  return 'sdk_not_ready';
}

function reportFeedAdDiagnostic(event: FeedAdDiagnosticEvent, error?: unknown): void {
  const message = `[Trendzip ads] ${event}`;
  if (event === 'initialization_failed' || event === 'no_fill' || event === 'render_failed') {
    if (error === undefined) {
      console.warn(message);
    } else {
      console.warn(message, { errorName: getErrorName(error) });
    }
    return;
  }

  console.info(message);
}

function getErrorName(error: unknown): string {
  return error instanceof Error ? error.name : 'unknown';
}

function noop(): void {}
