import { days, today } from '../format.js';

export const daysText = (n) => (n === null ? 'Not enough data yet' : days(n));
export const tasksText = (n) => `${n} ${n === 1 ? 'task' : 'tasks'}`;

// One bar for every month from the first task to now. A month without tasks shows as zero.
export function monthSeries(byMonth) {
  if (!byMonth.length) return [];
  const counts = new Map(byMonth.map((m) => [m.month, m.count]));
  const end = [today().slice(0, 7), byMonth.at(-1).month].sort().at(-1);
  const series = [];
  for (const date = new Date(`${byMonth[0].month}-01T00:00:00Z`); ; date.setUTCMonth(date.getUTCMonth() + 1)) {
    const key = date.toISOString().slice(0, 7);
    if (key > end) return series;
    const name = (options) => date.toLocaleDateString('en-GB', { timeZone: 'UTC', ...options });
    const value = counts.get(key) ?? 0;
    series.push({
      key,
      value,
      short: name({ month: 'short' }),
      label: name({ month: 'long', year: 'numeric' }),
      text: tasksText(value),
    });
  }
}
