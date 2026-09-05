import { describe, expect, it, vi } from 'vitest';

import { scheduleScrollRestoration } from './scroll-restoration';

type AnimationFrameCallback = FrameRequestCallback;

function createScrollWindow() {
  let nextFrameId = 1;
  const callbacks = new Map<number, AnimationFrameCallback>();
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

  return {
    cancelAnimationFrame,
    requestAnimationFrame,
    runFrame(frameId: number) {
      const callback = callbacks.get(frameId);
      callbacks.delete(frameId);
      callback?.(0);
    },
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
