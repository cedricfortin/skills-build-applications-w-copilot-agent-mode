import { useEffect, useState } from 'react';
import { getJson } from '../api/client.js';

export type ApiResource<T> = { status: 'loading' } | { status: 'error' } | { status: 'success'; data: T };

export function useApiResource<T>(path: string): ApiResource<T> {
  const [state, setState] = useState<ApiResource<T>>({ status: 'loading' });

  useEffect(() => {
    let active = true;
    setState({ status: 'loading' });
    getJson<T>(path)
      .then((data) => active && setState({ status: 'success', data }))
      .catch(() => active && setState({ status: 'error' }));
    return () => { active = false; };
  }, [path]);

  return state;
}
