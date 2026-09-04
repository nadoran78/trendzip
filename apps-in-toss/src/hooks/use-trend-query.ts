import { useCallback, useEffect, useState } from 'react';
import { getTrendApiErrorMessage } from '../lib/trend-api';

type QueryStatus = 'loading' | 'ready' | 'empty' | 'error';

type QueryState<T> = {
  requestKey: string;
  status: QueryStatus;
  data: T | null;
  message: string | null;
};

type UseTrendQueryOptions<T> = {
  key: string;
  load: (signal: AbortSignal) => Promise<T>;
  isEmpty: (data: T) => boolean;
};

export function useTrendQuery<T>({
  key,
  load,
  isEmpty,
}: UseTrendQueryOptions<T>) {
  const [retryCount, setRetryCount] = useState(0);
  const requestKey = `${key}:${retryCount}`;
  const [state, setState] = useState<QueryState<T>>({
    requestKey,
    status: 'loading',
    data: null,
    message: null,
  });

  useEffect(() => {
    const abortController = new AbortController();
    let isCurrent = true;

    Promise.resolve()
      .then(() => load(abortController.signal))
      .then((data) => {
        if (!isCurrent) return;

        setState({
          requestKey,
          status: isEmpty(data) ? 'empty' : 'ready',
          data,
          message: null,
        });
      })
      .catch((error: unknown) => {
        if (!isCurrent || abortController.signal.aborted) return;

        setState({
          requestKey,
          status: 'error',
          data: null,
          message: getTrendApiErrorMessage(error),
        });
      });

    return () => {
      isCurrent = false;
      abortController.abort();
    };
  }, [isEmpty, load, requestKey]);

  const retry = useCallback(() => {
    setRetryCount((count) => count + 1);
  }, []);

  if (state.requestKey !== requestKey) {
    return { status: 'loading' as const, data: null, message: null, retry };
  }

  return { status: state.status, data: state.data, message: state.message, retry };
}
