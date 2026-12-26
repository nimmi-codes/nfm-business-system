export function rupees(cents) {
  if (cents === null || cents === undefined) return '—';
  const sign = cents < 0 ? '- ' : '';
  const abs = Math.abs(cents);
  return `${sign}Rs. ${Math.floor(abs / 100).toLocaleString('en-LK')}.${String(abs % 100).padStart(2, '0')}`;
}

// "1,250.50" -> 125050 cents, without decimal rounding mistakes.
// Empty gives null. Something that is not an amount is sent as text so the server shows the error.
export function toCents(text) {
  const clean = String(text).replace(/[,\s]/g, '');
  if (!clean) return null;
  const match = clean.match(/^(\d{1,11})(?:\.(\d{1,2}))?$/);
  if (!match) return clean;
  return Number(match[1]) * 100 + Number((match[2] ?? '').padEnd(2, '0'));
}

export const fromCents = (cents) =>
  cents === null || cents === undefined ? '' : (cents / 100).toFixed(2).replace(/\.00$/, '');


export const showDate = (value) =>
  value
    ? new Date(`${value}T00:00:00Z`).toLocaleDateString('en-GB', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
        timeZone: 'UTC',
      })
    : '—';

export const today = () =>
  new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Colombo' }).format(new Date());

export function balanceText(cents) {
  if (cents === null) return 'No price yet';
  if (cents < 0) return `Paid ${rupees(-cents)} extra`;
  return rupees(cents);
}

// Saved records keep the old word "job". On screen it is "task".
export const categoryName = (category) => (category === 'Parts for a job' ? 'Parts for a task' : category);

// 210 -> "3 h 30 min"
export function duration(minutes) {
  if (!minutes) return '0 h';
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return [h && `${h} h`, m && `${m} min`].filter(Boolean).join(' ');
}

export const taskCodeOf = (job) => job.taskCode ?? (job.taskNo ? `T-${String(job.taskNo).padStart(4, '0')}` : '—');

export const days = (n) => `${n} ${n === 1 ? 'day' : 'days'}`;
