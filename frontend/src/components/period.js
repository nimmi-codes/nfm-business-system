import { useSearchParams } from 'react-router-dom';
import { today } from '../format.js';

export const PRESETS = [
  ['week', 'This week'],
  ['month', 'This month'],
  ['year', 'This year'],
  ['custom', 'Custom dates'],
];

function range(preset, custom) {
  const now = today();
  if (preset === 'year') return { from: `${now.slice(0, 4)}-01-01`, to: now };
  if (preset === 'week') {
    // Weeks start on Monday.
    const date = new Date(`${now}T00:00:00Z`);
    date.setUTCDate(date.getUTCDate() - ((date.getUTCDay() + 6) % 7));
    return { from: date.toISOString().slice(0, 10), to: now };
  }
  if (preset === 'custom') return custom;
  return { from: `${now.slice(0, 7)}-01`, to: now };
}

// The chosen period is kept in the page address, so it stays when you open a person.
export function usePeriod() {
  const [params, setParams] = useSearchParams();
  const preset = PRESETS.some(([p]) => p === params.get('period')) ? params.get('period') : 'month';
  const month = range('month');
  const custom = { from: params.get('from') || month.from, to: params.get('to') || month.to };
  const { from, to } = range(preset, custom);
  const valid = from <= to;
  const set = (changes) => setParams({ period: preset, ...custom, ...changes }, { replace: true });
  return { preset, from, to, valid, set, search: params.toString() ? `?${params}` : '' };
}
