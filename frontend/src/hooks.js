import { useCallback, useEffect, useState } from 'react';
import { api } from './api.js';

// Paginated list with filters/sort. update() changes filters and resets to page 1.
export function useList(path, initial = {}) {
  const [params, setParams] = useState({ page: 1, ...initial });
  const [state, setState] = useState({ loading: true, error: null, data: [], meta: null });
  const key = JSON.stringify(params);

  const load = useCallback(async () => {
    setState((s) => ({ ...s, loading: true, error: null }));
    try {
      const r = await api.get(path, params);
      setState({ loading: false, error: null, data: r.data, meta: r.meta });
    } catch (e) {
      setState((s) => ({ ...s, loading: false, error: e.message }));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [path, key]);

  useEffect(() => { load(); }, [load]);

  const update = (patch) =>
    setParams((p) => (Object.entries(patch).every(([k, v]) => p[k] === v) ? p : { ...p, ...patch, page: 1 }));
  const setPage = (page) => setParams((p) => ({ ...p, page }));
  const onSort = (sort) =>
    setParams((p) => ({ ...p, sort, order: p.sort === sort && p.order === 'asc' ? 'desc' : 'asc', page: 1 }));

  return { ...state, params, update, setPage, onSort, reload: load };
}

// Loads dropdown options once, e.g. departments for the doctor form
export function useOptions(path, params, mapFn) {
  const [opts, setOpts] = useState([]);
  useEffect(() => {
    api.get(path, { limit: 100, ...params }).then((r) => setOpts(r.data.map(mapFn))).catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return opts;
}

export const today = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};
