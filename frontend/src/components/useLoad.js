import { useCallback, useEffect, useRef, useState } from 'react';
import { api, lastSeen } from '../api.js';

// Loads data from the server and keeps the loading and error states.
// With "keep", the last answer shows at once while a new one is fetched.
export default function useLoad(path, { keep = false } = {}) {
  const before = () => (keep ? (lastSeen.get(path) ?? null) : null);
  const [state, setState] = useState(() => ({ data: before(), error: '', loading: true }));
  const latest = useRef(0);

  const reload = useCallback(async () => {
    const run = ++latest.current;
    setState((s) => ({ ...s, error: '', loading: true }));
    try {
      const data = await api(path);
      if (keep) lastSeen.set(path, data);
      if (run === latest.current) setState({ data, error: '', loading: false });
    } catch (err) {
      if (run === latest.current) setState({ data: null, error: err.message, loading: false });
    }
  }, [path, keep]);

  useEffect(() => {
    setState({ data: before(), error: '', loading: true });
    reload();
  }, [reload]);

  return { ...state, reload };
}
