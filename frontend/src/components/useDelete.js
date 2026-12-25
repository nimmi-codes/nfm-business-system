import { api } from '../api.js';
import { useConfirm } from './Confirm.jsx';
import { useToast } from './Toast.jsx';

export default function useDelete() {
  const toast = useToast();
  const ask = useConfirm();
  return async (path, after) => {
    if (!(await ask({ message: 'Delete this? This cannot be undone.', yes: 'Delete', danger: true }))) return;
    try {
      await api(path, { method: 'DELETE' });
      toast('Deleted');
      after();
    } catch (err) {
      toast(err.message, true);
    }
  };
}
