import { useCallback, useEffect, useRef, useState } from 'react';
import { ApiError } from '@/services/http';
import { useData } from '@/store/ui';

export interface ApiState<T> {
  data: T | undefined;
  error: ApiError | undefined;
  loading: boolean;
  retry: () => void;
}

/**
 * Small query hook. Clears data when its key changes (e.g. switching child) so stale numbers
 * never show for the wrong child; keeps data during background refetches after mutations.
 */
export function useApi<T>(fn: () => Promise<T>, key: unknown[]): ApiState<T> {
  const version = useData((s) => s.version);
  const keyStr = JSON.stringify(key);
  const [nonce, setNonce] = useState(0);
  const [state, setState] = useState<{ data?: T; error?: ApiError; loading: boolean; key: string }>({
    loading: true,
    key: keyStr,
  });
  const fnRef = useRef(fn);
  fnRef.current = fn;

  useEffect(() => {
    let alive = true;
    setState((s) =>
      s.key === keyStr ? { ...s, loading: true, error: undefined } : { loading: true, key: keyStr },
    );
    fnRef
      .current()
      .then((data) => alive && setState({ data, loading: false, key: keyStr }))
      .catch((e: unknown) => {
        if (!alive) return;
        const err = e instanceof ApiError ? e : new ApiError(0, 'NETWORK', 'Could not reach the server.');
        setState({ error: err, loading: false, key: keyStr });
      });
    return () => {
      alive = false;
    };
  }, [keyStr, version, nonce]);

  const retry = useCallback(() => setNonce((n) => n + 1), []);
  const fresh = state.key === keyStr;
  return {
    data: fresh ? state.data : undefined,
    error: fresh ? state.error : undefined,
    loading: !fresh || state.loading,
    retry,
  };
}
