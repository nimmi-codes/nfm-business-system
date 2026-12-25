import { useCallback, useEffect, useRef, useState } from 'react';
import { api } from '../api.js';

// Loads data from the server and keeps the loading and error states.
export default function useLoad(path) {
  const [state, setState] = useState({ data: null, error: '', loading: true });
  const latest = useRef(0);

  const reload = useCallback(async () => {
    const run = ++latest.current;
    setState((s) => ({ ...s, error: '', loading: true }));
    try {
      const data = await api(path);
      if (run === latest.current) setState({ data, error: '', loading: false });
    } catch (err) {
      if (run === latest.current) setState({ data: null, error: err.message, loading: false });
    }
  }, [path]);

  useEffect(() => {
    setState({ data: null, error: '', loading: true });
    reload();
  }, [reload]);

  return { ...state, reload };
}
