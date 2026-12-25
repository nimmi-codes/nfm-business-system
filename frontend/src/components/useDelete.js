import { api } from '../api.js';
import { useToast } from './Toast.jsx';

export default function useDelete() {
  const toast = useToast();
  return async (path, after) => {
    if (!window.confirm('Delete this? This cannot be undone.')) return;
    try {
      await api(path, { method: 'DELETE' });
      toast('Deleted');
      after();
    } catch (err) {
      toast(err.message, true);
    }
  };
}
