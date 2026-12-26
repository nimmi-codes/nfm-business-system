import { showDate } from '../format.js';
import Icon from './Icon.jsx';

const BUTTONS = {
  quotation: 'Mark Quotation Sent',
  approval: 'Mark Approval Received',
  advance: 'Mark Advance Received',
  work: 'Add Work Day',
  finished: 'Mark as Finished',
};
const NOT_DONE = { quotation: 'Not sent', approval: 'Not yet', advance: 'Not yet', balance: 'Not yet' };

// The road of a task, as a line of steps.
export default function Road({ job, isOwner, busy, onMark, onNoAdvance, onDate, onUnmark }) {
  const { steps } = job;
  const cancelled = job.status === 'Cancelled';
  const furthest = steps.reduce((last, step, i) => (step.done ? i : last), 0);

  return (
    <div className="road-wrap">
      <ol className="road glass glass-dark card">
        {steps.map((step, i) => {
          const state = step.current ? 'current' : step.done ? 'done' : 'waiting';
          // A step can be marked when the one before it is done.
          const canMark = !cancelled && !step.done && BUTTONS[step.key] && (i === 1 || steps[i - 1].done);
          // Only the latest marked step can be unmarked.
          // With work days, the start date comes from them.
          const fromDays = step.key === 'work' && job.workDays.length > 0;
          const canUnmark =
            !cancelled &&
            !fromDays &&
            step.done &&
            BUTTONS[step.key] &&
            !steps.slice(i + 1).some((s) => s.done && s.key !== 'balance') &&
            !(step.state === 'got' && !isOwner);
          const words = step.done
            ? step.date
              ? showDate(step.date)
              : 'Done, date not known'
            : i < furthest
              ? 'Not marked'
              : (NOT_DONE[step.key] ?? 'Waiting');

          return (
            <li key={step.key} className={`road-step road-${state}`} aria-current={step.current ? 'step' : undefined}>
              <span className="road-dot">{step.done && !step.current ? <Icon name="check" /> : i + 1}</span>
              <div className="road-text">
                <strong>{step.label}</strong>
                <span>
                  {step.current && <b>Now · </b>}
                  {words}
                </span>
                {step.key === 'balance' && step.current && (
                  <small>Add the payment below with Add Income, type Balance.</small>
                )}
              </div>
              <span className="row-actions">
                {canMark && (
                  <button type="button" className="btn btn-small btn-primary" disabled={busy} onClick={() => onMark(step)}>
                    {BUTTONS[step.key]}
                  </button>
                )}
                {canMark && step.key === 'advance' && (
                  <button type="button" className="btn btn-small" disabled={busy} onClick={onNoAdvance}>
                    No Advance Needed
                  </button>
                )}
                {!cancelled && !fromDays && step.done && BUTTONS[step.key] && (
                  <button type="button" className="btn btn-small" onClick={() => onDate(step)}>
                    Change date
                  </button>
                )}
                {canUnmark && (
                  <button type="button" className="btn btn-small btn-danger" disabled={busy} onClick={() => onUnmark(step)}>
                    Unmark
                  </button>
                )}
              </span>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
