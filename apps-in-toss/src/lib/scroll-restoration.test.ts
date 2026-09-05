import { describe, expect, it, vi } from 'vitest';

import {
  schedulePlayerReturnScrollRestoration,
  scheduleScrollRestoration,
} from './scroll-restoration';

type AnimationFrameCallback = FrameRequestCallback;

function createScrollWindow() {
  let nextFrameId = 1;
  let nextTimeoutId = 1;
  let scrollY = 0;
  const callbacks = new Map<number, AnimationFrameCallback>();
  const timeouts = new Map<number, () => void>();
  const requestAnimationFrame = vi.fn((callback: AnimationFrameCallback) => {
    const frameId = nextFrameId;
    nextFrameId += 1;
    callbacks.set(frameId, callback);
    return frameId;
  });
  const cancelAnimationFrame = vi.fn((frameId: number) => {
    callbacks.delete(frameId);
  });
  const scrollTo = vi.fn();
  const setTimeout = vi.fn((callback: () => void) => {
    const timeoutId = nextTimeoutId;
    nextTimeoutId += 1;
    timeouts.set(timeoutId, callback);
    return timeoutId;
  });
  const clearTimeout = vi.fn((timeoutId: number) => {
    timeouts.delete(timeoutId);
  });

  return {
    clearTimeout,
    cancelAnimationFrame,
    readScrollY: () => scrollY,
    requestAnimationFrame,
    runFrame(frameId: number) {
      const callback = callbacks.get(frameId);
      callbacks.delete(frameId);
      callback?.(0);
    },
    runTimeout(timeoutId: number) {
      const callback = timeouts.get(timeoutId);
      timeouts.delete(timeoutId);
      callback?.();
    },
    setScrollY(value: number) {
      scrollY = value;
    },
    setTimeout,
    scrollTo,
  };
}

describe('scheduleScrollRestoration', () => {
  it('restores the scroll position after the next animation frame', () => {
    const scrollWindow = createScrollWindow();

    scheduleScrollRestoration(384, scrollWindow);

    expect(scrollWindow.scrollTo).not.toHaveBeenCalled();
    scrollWindow.runFrame(1);
    expect(scrollWindow.scrollTo).toHaveBeenCalledWith({ top: 384, behavior: 'auto' });
  });

  it('cancels the pending restoration when the route changes again', () => {
    const scrollWindow = createScrollWindow();
    const cancelRestoration = scheduleScrollRestoration(384, scrollWindow);

    cancelRestoration();
    scrollWindow.runFrame(1);

    expect(scrollWindow.cancelAnimationFrame).toHaveBeenCalledWith(1);
    expect(scrollWindow.scrollTo).not.toHaveBeenCalled();
  });
});

describe('schedulePlayerReturnScrollRestoration', () => {
  it('keeps an already restored position and only corrects a later native reset', () => {
    const scrollWindow = createScrollWindow();
    scrollWindow.setScrollY(384);

    schedulePlayerReturnScrollRestoration(384, scrollWindow);
    scrollWindow.runFrame(1);

    expect(scrollWindow.scrollTo).not.toHaveBeenCalled();

    scrollWindow.setScrollY(0);
    scrollWindow.runTimeout(1);

    expect(scrollWindow.scrollTo).toHaveBeenCalledWith({ top: 384, behavior: 'auto' });
  });

  it('cancels the bounded late correction when the route changes again', () => {
    const scrollWindow = createScrollWindow();
    scrollWindow.setScrollY(384);
    const cancelRestoration = schedulePlayerReturnScrollRestoration(384, scrollWindow);

    scrollWindow.runFrame(1);
    cancelRestoration();
    scrollWindow.setScrollY(0);
    scrollWindow.runTimeout(1);

    expect(scrollWindow.clearTimeout).toHaveBeenCalledWith(1);
    expect(scrollWindow.scrollTo).not.toHaveBeenCalled();
  });
});
