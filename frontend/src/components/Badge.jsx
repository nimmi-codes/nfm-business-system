// A soft coloured label that always shows the word.
// Works for job status, customer label, attendance, damage cause and role.
const TONES = {
  Waiting: 'neutral',
  'Quotation to send': 'neutral',
  'Approval waiting': 'amber',
  'Advance waiting': 'amber',
  'Ready to start work': 'blue',
  'Work in progress': 'blue',
  'Balance waiting': 'amber',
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
  'Going up': 'green',
  'Going down': 'red',
  Steady: 'blue',
  'Not enough data yet': 'neutral',
};

export default function Badge({ value }) {
  return <span className={`badge badge-${TONES[value] ?? 'neutral'}`}>{value}</span>;
}
