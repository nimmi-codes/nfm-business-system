import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Icon from '../../components/Icon.jsx';
import JobForm, { JOB_STATUSES } from '../../components/JobForm.jsx';
import JobTable from '../../components/JobTable.jsx';
import Modal from '../../components/Modal.jsx';
import { PageHeader } from '../../components/Page.jsx';
import { Loaded, NoResults } from '../../components/States.jsx';
import { useToast } from '../../components/Toast.jsx';
import useLoad from '../../components/useLoad.js';

const NO_FILTER = { text: '', status: '' };

export default function Jobs() {
  const jobs = useLoad('/jobs');
  const [adding, setAdding] = useState(false);
  // "typed" is what is in the boxes. "filter" is what was searched.
  const [typed, setTyped] = useState(NO_FILTER);
  const [filter, setFilter] = useState(NO_FILTER);
  const navigate = useNavigate();
  const toast = useToast();

  const matches = (j) =>
    (!filter.status || j.status === filter.status) &&
    `${j.customerId?.name} ${j.type} ${j.details} ${j.status}`.toLowerCase().includes(filter.text.toLowerCase());

  const clear = () => {
    setTyped(NO_FILTER);
    setFilter(NO_FILTER);
  };

  return (
    <>
      <PageHeader
        chip="Management"
        title={
          <>
            All your <em>jobs</em>
          </>
        }
        actions={
          <button type="button" className="btn btn-primary" onClick={() => setAdding(true)}>
            Add Job
          </button>
        }
      />

      <Modal open={adding} title="New job" full onClose={() => setAdding(false)}>
        <JobForm
          onCancel={() => setAdding(false)}
          onSaved={(job) => {
            setAdding(false);
            toast('Job saved');
            navigate(`/admin/jobs/${job._id}`);
          }}
        />
      </Modal>

      <Loaded load={jobs}>
        {(data) => {
          const found = data.filter(matches);
          return (
            <>
              {data.length > 0 && (
                <form
                  className="glass searchbar"
                  role="search"
                  onSubmit={(e) => {
                    e.preventDefault();
                    setFilter(typed);
                  }}
                >
                  <Icon name="search" />
                  <input
                    type="search"
                    placeholder="Search jobs"
                    aria-label="Search jobs"
                    value={typed.text}
                    onChange={(e) => setTyped({ ...typed, text: e.target.value })}
                  />
                  <select
                    aria-label="Status"
                    value={typed.status}
                    onChange={(e) => setTyped({ ...typed, status: e.target.value })}
                  >
                    <option value="">All statuses</option>
                    {JOB_STATUSES.map((s) => (
                      <option key={s}>{s}</option>
                    ))}
                  </select>
                  <button className="btn btn-primary btn-small">Search</button>
                </form>
              )}
              {data.length > 0 && !found.length ? (
                <NoResults onClear={clear}>No jobs match</NoResults>
              ) : (
                <JobTable jobs={found} empty="No jobs yet" />
              )}
            </>
          );
        }}
      </Loaded>
    </>
  );
}
