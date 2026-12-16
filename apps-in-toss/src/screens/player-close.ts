type AnimationFrameController = Pick<
  Window,
  'cancelAnimationFrame' | 'requestAnimationFrame'
>;

/**
 * Lets the WebView paint the player without its iframe before navigating away.
 */
export function schedulePlayerClose(
  onClose: () => void,
  animationFrameController: AnimationFrameController = window,
): () => void {
  let secondFrameId: number | null = null;
  const firstFrameId = animationFrameController.requestAnimationFrame(() => {
    secondFrameId = animationFrameController.requestAnimationFrame(onClose);
  });

  return () => {
    animationFrameController.cancelAnimationFrame(firstFrameId);

    if (secondFrameId !== null) {
      animationFrameController.cancelAnimationFrame(secondFrameId);
    }
  };
}
