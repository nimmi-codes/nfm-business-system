import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Icon from '../../components/Icon.jsx';
import JobForm from '../../components/JobForm.jsx';
import JobTable from '../../components/JobTable.jsx';
import Modal from '../../components/Modal.jsx';
import { PageHeader } from '../../components/Page.jsx';
import { Empty, Loaded, NoResults } from '../../components/States.jsx';
import StepBars, { barsFor } from '../../components/StepBars.jsx';
import { useToast } from '../../components/Toast.jsx';
import useLoad from '../../components/useLoad.js';

const STEPS = [
  'Quotation to send',
  'Approval waiting',
  'Advance waiting',
  'Ready to start work',
  'Work in progress',
  'Balance waiting',
  'Finished',
  'Cancelled',
];
const NO_FILTER = { text: '', step: '' };

export default function Jobs() {
  const jobs = useLoad('/jobs', { keep: true });
  const [adding, setAdding] = useState(false);
  // "typed" is what is in the boxes. "filter" is what was searched.
  const [typed, setTyped] = useState(NO_FILTER);
  const [filter, setFilter] = useState(NO_FILTER);
  // The percentage bar that was clicked, to show the tasks waiting at that step.
  const [picked, setPicked] = useState(null);
  const navigate = useNavigate();
  const toast = useToast();

  const matches = (j) =>
    (!filter.step || j.currentStep === filter.step) &&
    `${j.taskCode} ${j.customerId?.name} ${j.type} ${j.details}`.toLowerCase().includes(filter.text.toLowerCase());

  const clear = () => {
    setTyped(NO_FILTER);
    setFilter(NO_FILTER);
  };

  const pickBar = (key) => {
    clear();
    setPicked(key);
  };

  return (
    <>
      <PageHeader
        chip="Management"
        title={
          <>
            All your <em>tasks</em>
          </>
        }
        actions={
          <button type="button" className="btn btn-primary" onClick={() => setAdding(true)}>
            Add Task
          </button>
        }
      />

      <Modal open={adding} title="New task" full onClose={() => setAdding(false)}>
        <JobForm
          onCancel={() => setAdding(false)}
          onSaved={(job) => {
            setAdding(false);
            toast('Task saved');
            navigate(`/admin/tasks/${job._id}`);
          }}
        />
      </Modal>

      <Loaded load={jobs}>
        {(data) => {
          const bars = barsFor(data);
          const bar = bars.find((b) => b.key === picked);
          const found = bar ? bar.waiting : data.filter(matches);
          return (
            <>
              <StepBars bars={bars} selected={picked} onSelect={pickBar} />
              {data.length > 0 && (
                <form
                  className="glass searchbar"
                  role="search"
                  onSubmit={(e) => {
                    e.preventDefault();
                    setPicked(null);
                    setFilter(typed);
                  }}
                >
                  <Icon name="search" />
                  <input
                    type="search"
                    placeholder="Search tasks"
                    aria-label="Search tasks"
                    value={typed.text}
                    onChange={(e) => setTyped({ ...typed, text: e.target.value })}
                  />
                  <select
                    aria-label="Step"
                    value={typed.step}
                    onChange={(e) => setTyped({ ...typed, step: e.target.value })}
                  >
                    <option value="">All steps</option>
                    {STEPS.map((s) => (
                      <option key={s}>{s}</option>
                    ))}
                  </select>
                  <button className="btn btn-primary btn-small">Search</button>
                </form>
              )}
              {bar && (
                <p className="bar-note" role="status">
                  <span>
                    {bar.title}: {found.length} {found.length === 1 ? 'task' : 'tasks'} waiting
                  </span>
                  <button type="button" className="btn btn-small" onClick={() => setPicked(null)}>
                    Show all tasks
                  </button>
                </p>
              )}
              {bar && !found.length ? (
                <Empty>No tasks are waiting here</Empty>
              ) : data.length > 0 && !found.length ? (
                <NoResults onClear={clear}>No tasks match</NoResults>
              ) : (
                <JobTable jobs={found} empty="No tasks yet" />
              )}
            </>
          );
        }}
      </Loaded>
    </>
  );
}
