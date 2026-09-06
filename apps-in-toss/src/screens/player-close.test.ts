import { describe, expect, it, vi } from 'vitest';

import { schedulePlayerClose } from './player-close';

type AnimationFrameCallback = FrameRequestCallback;

function createAnimationFrameController() {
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

  return {
    cancelAnimationFrame,
    requestAnimationFrame,
    runFrame(frameId: number) {
      const callback = callbacks.get(frameId);
      callbacks.delete(frameId);
      callback?.(0);
    },
  };
}

describe('schedulePlayerClose', () => {
  it('waits for two animation frames before closing', () => {
    const onClose = vi.fn();
    const animationFrameController = createAnimationFrameController();

    schedulePlayerClose(onClose, animationFrameController);

    expect(onClose).not.toHaveBeenCalled();
    animationFrameController.runFrame(1);
    expect(onClose).not.toHaveBeenCalled();
    animationFrameController.runFrame(2);
    expect(onClose).toHaveBeenCalledOnce();
  });

  it('cancels a pending close before the second frame', () => {
    const onClose = vi.fn();
    const animationFrameController = createAnimationFrameController();
    const cancelClose = schedulePlayerClose(onClose, animationFrameController);

    animationFrameController.runFrame(1);
    cancelClose();
    animationFrameController.runFrame(2);

    expect(onClose).not.toHaveBeenCalled();
    expect(animationFrameController.cancelAnimationFrame).toHaveBeenCalledWith(1);
    expect(animationFrameController.cancelAnimationFrame).toHaveBeenCalledWith(2);
  });
});
