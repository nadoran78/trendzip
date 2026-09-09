declare const __DEBUG_BUILD__: boolean;

export async function initializeDebugConsole(): Promise<void> {
  if (!__DEBUG_BUILD__) return;

  try {
    const { maybeAttach, mountEruda } = await import('@apps-in-toss/debug-console');
    mountEruda();
    maybeAttach();
  } catch {
    console.warn('[Trendzip debug] console initialization failed');
  }
}
