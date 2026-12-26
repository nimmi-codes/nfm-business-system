import { duration, showDate } from '../format.js';

const asDate = (value) => new Date(`${value}T00:00:00Z`);
const iso = (date) => date.toISOString().slice(0, 10);
const format = (value, options) => asDate(value).toLocaleDateString('en-GB', { timeZone: 'UTC', ...options });

function keyOf(value, by) {
  if (by === 'month') return value.slice(0, 7);
  if (by === 'day') return value;
  const date = asDate(value);
  date.setUTCDate(date.getUTCDate() - ((date.getUTCDay() + 6) % 7));
  return iso(date);
}

// Time worked added up by day, week or month. A day with no recorded time shows as zero.
export function buckets(timeline, from, to, by) {
  const totals = new Map();
  for (let d = asDate(from); iso(d) <= to; d.setUTCDate(d.getUTCDate() + 1)) totals.set(keyOf(iso(d), by), 0);
  for (const { date, minutes } of timeline) totals.set(keyOf(date, by), (totals.get(keyOf(date, by)) ?? 0) + minutes);

  return [...totals].map(([key, value]) => {
    const short = by === 'month' ? format(`${key}-01`, { month: 'short' }) : format(key, { day: 'numeric', month: 'short' });
    const label =
      by === 'month'
        ? format(`${key}-01`, { month: 'long', year: 'numeric' })
        : by === 'week'
          ? `Week from ${showDate(key)}`
          : showDate(key);
    return { key, value, short, label, text: duration(value) };
  });
}
