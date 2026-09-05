type ScrollRestorationWindow = Pick<
  Window,
  'cancelAnimationFrame' | 'requestAnimationFrame' | 'scrollTo'
>;

export function scheduleScrollRestoration(
  scrollY: number,
  scrollWindow: ScrollRestorationWindow = window,
): () => void {
  const frameId = scrollWindow.requestAnimationFrame(() => {
    scrollWindow.scrollTo({ top: scrollY, behavior: 'auto' });
  });

  return () => scrollWindow.cancelAnimationFrame(frameId);
}
