// The three percentage bars at the top of Tasks. Cancelled tasks are not counted.
const step = (job, key) => job.steps.find((s) => s.key === key);
const done = (job, key) => step(job, key).done;

export function barsFor(jobs) {
  const live = jobs.filter((j) => j.status !== 'Cancelled');
  const sent = live.filter((j) => done(j, 'quotation'));
  const approved = live.filter((j) => done(j, 'approval'));
  // "No advance needed" tasks are left out of the advance bar, and counted beside it.
  const noAdvance = approved.filter((j) => step(j, 'advance').state === 'none');
  const needAdvance = approved.filter((j) => step(j, 'advance').state !== 'none');

  const bar = (key, title, all, stepKey) => ({
    key,
    title,
    total: all.length,
    count: all.filter((j) => done(j, stepKey)).length,
    waiting: all.filter((j) => !done(j, stepKey)),
  });

  return [
    { ...bar('quotation', 'Quotations', live, 'quotation'), about: 'sent, out of tasks received', words: ['sent', 'to send'] },
    { ...bar('approval', 'Approvals', sent, 'approval'), about: 'received, out of quotations sent', words: ['approved', 'not approved yet'] },
    {
      ...bar('advance', 'Advance money', needAdvance, 'advance'),
      about: 'received, out of approved tasks that need it',
      words: ['received', 'not received yet'],
      note: `${noAdvance.length} ${noAdvance.length === 1 ? 'needs' : 'need'} no advance`,
    },
  ];
}

// 199 of 200 shows 99%, so 100% always means nothing is left.
const percentOf = (count, total) => (count === total ? 100 : Math.min(99, Math.round((count / total) * 100)));

export default function StepBars({ bars, selected, onSelect }) {
  return (
    <div className="step-bars">
      {bars.map(({ key, title, about, total, count, words, note }) => {
        const percent = total ? percentOf(count, total) : 0;
        return (
          <button
            key={key}
            type="button"
            className={`glass glass-dark step-bar${selected === key ? ' is-selected' : ''}`}
            aria-pressed={selected === key}
            onClick={() => onSelect(selected === key ? null : key)}
          >
            <span className="step-bar-head">
              <span className="step-bar-title">{title}</span>
              <strong>{total ? `${percent}%` : 'No data yet'}</strong>
            </span>
            <span className="step-bar-about">{about}</span>
            <span className="progress" aria-hidden="true">
              <span style={{ width: `${percent}%` }} />
            </span>
            <span className="step-bar-numbers">
              {total ? `${count} of ${total} ${words[0]}, ${total - count} ${words[1]}` : 'Nothing to count yet'}
              {note && ` · ${note}`}
            </span>
          </button>
        );
      })}
    </div>
  );
}
