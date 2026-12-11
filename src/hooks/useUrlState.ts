import { useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';

/** Tabs and filters live in the URL so links and Back work. */
export function useUrlParam(name: string, fallback: string): [string, (v: string) => void] {
  const [params, setParams] = useSearchParams();
  const value = params.get(name) ?? fallback;
  const set = useCallback(
    (v: string) => {
      setParams(
        (prev) => {
          const next = new URLSearchParams(prev);
          if (!v || v === fallback) next.delete(name);
          else next.set(name, v);
          return next;
        },
        { replace: false },
      );
    },
    [name, fallback, setParams],
  );
  return [value, set];
}
