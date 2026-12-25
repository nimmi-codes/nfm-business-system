// A soft coloured label that always shows the word.
// Works for job status, customer label, attendance, damage cause and role.
const TONES = {
  Waiting: 'neutral',
  'In Progress': 'amber',
  Finished: 'green',
  Cancelled: 'red',
  Good: 'green',
  Slow: 'amber',
  Risky: 'red',
  'On time': 'green',
  Late: 'red',
  'Normal wear': 'neutral',
  Accident: 'amber',
  'Careless use': 'red',
  Owner: 'blue',
  'Office staff': 'blue',
  Staff: 'neutral',
  'Waiting for approval': 'amber',
};

export default function Badge({ value }) {
  return <span className={`badge badge-${TONES[value] ?? 'neutral'}`}>{value}</span>;
}
