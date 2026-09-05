type ScrollPositionDocument = Pick<Document, 'body' | 'documentElement' | 'scrollingElement'>;
type ScrollPositionWindow = Pick<Window, 'pageYOffset' | 'scrollY'>;

export function readScrollY(
  scrollWindow: ScrollPositionWindow = window,
  scrollDocument: ScrollPositionDocument = document,
): number {
  return Math.max(
    normalizeScrollY(scrollWindow.scrollY),
    normalizeScrollY(scrollWindow.pageYOffset),
    normalizeScrollY(scrollDocument.scrollingElement?.scrollTop),
    normalizeScrollY(scrollDocument.documentElement.scrollTop),
    normalizeScrollY(scrollDocument.body.scrollTop),
  );
}

function normalizeScrollY(value: number | undefined): number {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0 ? value : 0;
}
