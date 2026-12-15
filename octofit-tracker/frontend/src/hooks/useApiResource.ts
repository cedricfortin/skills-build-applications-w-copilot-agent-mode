import { useEffect, useState } from 'react';

export type ApiResource<T> = { status: 'loading' } | { status: 'error' } | { status: 'success'; data: T };

// `load` should wrap the shared API client; it re-runs only when `deps` change.
export function useApiResource<T>(load: () => Promise<T>, deps: readonly unknown[] = []): ApiResource<T> {
  const [state, setState] = useState<ApiResource<T>>({ status: 'loading' });

  useEffect(() => {
    let active = true;
    setState({ status: 'loading' });
    load()
      .then((data) => active && setState({ status: 'success', data }))
      .catch(() => active && setState({ status: 'error' }));
    return () => { active = false; };
  }, deps);

  return state;
}
