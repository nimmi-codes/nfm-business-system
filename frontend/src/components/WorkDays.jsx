import { api } from '../api.js';
import { duration, showDate, today } from '../format.js';
import { Field, FormBody, useForm } from './Form.jsx';
import MultiSelect from './MultiSelect.jsx';
import { Section, StatCard } from './Page.jsx';
import { Empty, Loaded } from './States.jsx';
import { useToast } from './Toast.jsx';
import useDelete from './useDelete.js';
import useLoad from './useLoad.js';

const nameOf = (person) => person.staffId?.name ?? 'Unknown';
const minutesOf = (day) => day.people.reduce((sum, p) => sum + (p.minutes ?? 0), 0);
export const isMissingTime = (day) => !day.people.length || day.people.some((p) => !p.minutes);
export const totalMinutes = (days) => days.reduce((sum, day) => sum + minutesOf(day), 0);
export const workerNames = (days) => [...new Set(days.flatMap((day) => day.people.map(nameOf)))];

// The form for a new work day, or for changing its date and people.
export function DayForm({ jobId, day, onSaved, onCancel }) {
  const staff = useLoad('/staff');
  const form = useForm({
    date: day?.date ?? today(),
    staffIds: day?.people.map((p) => p.staffId?._id) ?? [],
  });

  return (
    <Loaded load={staff}>
      {(list) => {
        // Technical staff only, plus anyone already on this day.
        const options = list
          .filter((s) => s.technical || form.values.staffIds.includes(s._id))
          .map((s) => [s._id, s.name]);
        return (
          <FormBody
            form={form}
            saveLabel="Save Day"
            onCancel={onCancel}
            onSubmit={async (values) => {
              await api(`/jobs/${jobId}/days${day ? `/${day._id}` : ''}`, {
                method: day ? 'PUT' : 'POST',
                body: values,
              });
              onSaved();
            }}
          >
            <Field label="Date" type="date" max={today()} {...form.bind('date')} />
            <MultiSelect
              label="Who is working"
              placeholder="Search staff"
              empty="No technical staff yet. Add them on the Staff tab."
              values={form.values.staffIds}
              error={form.errors.staffIds}
              options={options}
              onChange={(ids) => form.set('staffIds', ids)}
            />
          </FormBody>
        );
      }}
    </Loaded>
  );
}

// "90" minutes -> hours 1, minutes 30
const split = (minutes) => (minutes ? [String(Math.floor(minutes / 60)), String(minutes % 60)] : ['', '']);

// Empty gives null. Something wrong is sent as -1, so the server shows the error.
function join(hours, minutes) {
  if (hours === '' && minutes === '') return null;
  const h = Number(hours || 0);
  const m = Number(minutes || 0);
  const ok = Number.isInteger(h) && Number.isInteger(m) && h >= 0 && m >= 0 && m < 60;
  return ok ? h * 60 + m : -1;
}

function DayCard({ jobId, day, number, highlight, locked, isOwner, onEdit, onChanged }) {
  const toast = useToast();
  const remove = useDelete();
  const initial = {};
  for (const p of day.people) [initial[`h${p.staffId?._id}`], initial[`m${p.staffId?._id}`]] = split(p.minutes);
  const form = useForm(initial);
  const hasTime = day.people.some((p) => p.minutes);

  const save = async (values) => {
    const times = day.people.map((p) => ({
      staffId: p.staffId?._id,
      minutes: join(values[`h${p.staffId?._id}`], values[`m${p.staffId?._id}`]),
    }));
    await api(`/jobs/${jobId}/days/${day._id}/time`, { method: 'PUT', body: { times } });
    toast('Time saved');
    onChanged();
  };

  return (
    <li id={`day-${day._id}`} className={`glass glass-dark card day${highlight ? ' is-missing' : ''}`}>
      <div className="day-head">
        <h3>
          Day {number} <span>{showDate(day.date)}</span>
        </h3>
        <span className="row-actions">
          {!locked && (
            <button type="button" className="btn btn-small" onClick={onEdit}>
              Edit
            </button>
          )}
          {!locked && (isOwner || !hasTime) && (
            <button
              type="button"
              className="btn btn-small btn-danger"
              onClick={() => remove(`/jobs/${jobId}/days/${day._id}`, onChanged)}
            >
              Delete
            </button>
          )}
        </span>
      </div>

      <form onSubmit={form.submit(save)} noValidate>
        {form.message && (
          <div className="alert alert-error" role="alert">
            {form.message}
          </div>
        )}
        <ul className="people">
          {day.people.map((p) => {
            const id = p.staffId?._id;
            const box = (part, unit, max) => (
              <label>
                <input
                  type="number"
                  inputMode="numeric"
                  min="0"
                  max={max}
                  aria-label={`${unit} for ${nameOf(p)} on day ${number}`}
                  value={form.values[`${part}${id}`] ?? ''}
                  disabled={locked}
                  onChange={(e) => form.set(`${part}${id}`, e.target.value)}
                />
                {unit === 'Hours' ? 'h' : 'min'}
              </label>
            );
            return (
              <li key={id}>
                <span className="person">{nameOf(p)}</span>
                <span className="time">
                  {box('h', 'Hours', 24)}
                  {box('m', 'Minutes', 59)}
                </span>
                <span className="saved">{p.minutes ? duration(p.minutes) : 'Time not entered'}</span>
                {form.errors[id] && <p className="field-error">{form.errors[id]}</p>}
              </li>
            );
          })}
        </ul>
        <div className="day-foot">
          <span>
            Total for the day: <strong>{duration(minutesOf(day))}</strong>
          </span>
          {!locked && (
            <button className="btn btn-small btn-primary" disabled={form.busy}>
              {form.busy ? 'Saving…' : 'Save Time'}
            </button>
          )}
        </div>
      </form>
    </li>
  );
}

export default function WorkDays({ job, isOwner, highlight, onAdd, onEdit, onChanged }) {
  const days = job.workDays;
  const locked = job.status === 'Cancelled';
  return (
    <Section
      title="Work days"
      actions={
        !locked && (
          <button type="button" className="btn btn-primary" onClick={onAdd}>
            Add Work Day
          </button>
        )
      }
    >
      {days.length === 0 ? (
        <Empty>No work days yet</Empty>
      ) : (
        <>
          <div className="stats">
            <StatCard label="Total days" value={days.length} />
            <StatCard label="Total hours" value={duration(totalMinutes(days))} />
          </div>
          <ol className="days">
            {days.map((day, i) => (
              <DayCard
                // Drawn again when the saved people or times change.
                key={`${day._id}:${day.people.map((p) => `${p.staffId?._id}=${p.minutes}`).join()}`}
                jobId={job._id}
                day={day}
                number={i + 1}
                highlight={highlight === day._id}
                locked={locked}
                isOwner={isOwner}
                onEdit={() => onEdit(day)}
                onChanged={onChanged}
              />
            ))}
          </ol>
        </>
      )}
    </Section>
  );
}
