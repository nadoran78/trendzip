import { readScrollY } from './scroll-position';

type ScrollRestorationWindow = {
  cancelAnimationFrame: (frameId: number) => void;
  requestAnimationFrame: (callback: FrameRequestCallback) => number;
  scrollTo: (options: ScrollToOptions) => void;
};

type PlayerReturnScrollRestorationWindow = ScrollRestorationWindow & {
  clearTimeout: (timeoutId: number) => void;
  readScrollY: () => number;
  setTimeout: (callback: () => void, delay?: number) => number;
};

const PLAYER_RETURN_SETTLE_DELAY_MS = 240;

export function scheduleScrollRestoration(
  scrollY: number,
  scrollWindow: ScrollRestorationWindow = window,
): () => void {
  const frameId = scrollWindow.requestAnimationFrame(() => {
    scrollWindow.scrollTo({ top: scrollY, behavior: 'auto' });
  });

  return () => scrollWindow.cancelAnimationFrame(frameId);
}

/**
 * iOS WebView can apply its own scroll reset after a YouTube iframe closes.
 * Keep this bounded to player returns and correct only when that reset wins.
 */
export function schedulePlayerReturnScrollRestoration(
  scrollY: number,
  scrollWindow: PlayerReturnScrollRestorationWindow = createBrowserScrollRestorationWindow(),
): () => void {
  let settleTimeoutId: number | null = null;
  const restoreIfNeeded = () => {
    if (Math.abs(scrollWindow.readScrollY() - scrollY) <= 1) return;

    scrollWindow.scrollTo({ top: scrollY, behavior: 'auto' });
  };
  const frameId = scrollWindow.requestAnimationFrame(() => {
    restoreIfNeeded();
    settleTimeoutId = scrollWindow.setTimeout(restoreIfNeeded, PLAYER_RETURN_SETTLE_DELAY_MS);
  });

  return () => {
    scrollWindow.cancelAnimationFrame(frameId);
    if (settleTimeoutId !== null) {
      scrollWindow.clearTimeout(settleTimeoutId);
    }
  };
}

function createBrowserScrollRestorationWindow(): PlayerReturnScrollRestorationWindow {
  return {
    cancelAnimationFrame: (frameId) => window.cancelAnimationFrame(frameId),
    clearTimeout: (timeoutId) => window.clearTimeout(timeoutId),
    readScrollY,
    requestAnimationFrame: (callback) => window.requestAnimationFrame(callback),
    scrollTo: (options) => window.scrollTo(options),
    setTimeout: (callback, delay) => window.setTimeout(callback, delay),
  };
}
