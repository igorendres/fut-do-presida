import { useCallback, useEffect, useRef, useState } from 'react';
import { DATA_CHANGED_EVENT } from '@/lib/data-events';

type AsyncState<T> = {
  data: T | null;
  error: string | null;
  loading: boolean;
};

export function useAsyncData<T>(
  loader: () => Promise<T>,
  deps: readonly unknown[],
  options: { enabled?: boolean } = {},
) {
  const { enabled = true } = options;
  const [state, setState] = useState<AsyncState<T>>({ data: null, error: null, loading: enabled });
  const [reloadKey, setReloadKey] = useState(0);

  // Sempre usa o loader mais recente (evita closure obsoleta fora dos deps).
  const loaderRef = useRef(loader);
  loaderRef.current = loader;

  const reload = useCallback(() => {
    setReloadKey((key) => key + 1);
  }, []);

  useEffect(() => {
    const handleChange = () => setReloadKey((key) => key + 1);
    window.addEventListener(DATA_CHANGED_EVENT, handleChange);
    return () => window.removeEventListener(DATA_CHANGED_EVENT, handleChange);
  }, []);

  useEffect(() => {
    if (!enabled) {
      setState({ data: null, error: null, loading: false });
      return;
    }

    let active = true;
    // Stale-while-revalidate: mantém os dados antigos visíveis durante o reload.
    setState((current) => ({ ...current, error: null, loading: true }));

    loaderRef.current()
      .then((data) => {
        if (active) {
          setState({ data, error: null, loading: false });
        }
      })
      .catch((error: unknown) => {
        if (!active) {
          return;
        }
        const message = error instanceof Error ? error.message : 'Falha ao carregar dados';
        setState((current) => ({ data: current.data, error: message, loading: false }));
      });

    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, reloadKey, enabled]);

  return { ...state, reload };
}
