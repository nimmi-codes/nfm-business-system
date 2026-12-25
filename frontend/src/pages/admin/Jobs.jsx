import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import JobForm from '../../components/JobForm.jsx';
import JobTable from '../../components/JobTable.jsx';
import { Loaded } from '../../components/States.jsx';
import { useToast } from '../../components/Toast.jsx';
import useLoad from '../../components/useLoad.js';

export default function Jobs() {
  const jobs = useLoad('/jobs');
  const [adding, setAdding] = useState(false);
  const [search, setSearch] = useState('');
  const navigate = useNavigate();
  const toast = useToast();

  const matches = (j) =>
    `${j.customerId?.name} ${j.type} ${j.details} ${j.status}`.toLowerCase().includes(search.toLowerCase());

  return (
    <>
      <div className="page-head">
        <h1>Jobs</h1>
        {!adding && (
          <button type="button" className="btn btn-primary" onClick={() => setAdding(true)}>
            Add Job
          </button>
        )}
      </div>

      {adding && (
        <JobForm
          onCancel={() => setAdding(false)}
          onSaved={(job) => {
            toast('Job saved');
            navigate(`/admin/jobs/${job._id}`);
          }}
        />
      )}

      <Loaded load={jobs}>
        {(data) => (
          <>
            {data.length > 0 && (
              <input
                className="search"
                type="search"
                placeholder="Search jobs"
                aria-label="Search jobs"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            )}
            <JobTable jobs={data.filter(matches)} empty={data.length ? 'No jobs match' : 'No jobs yet'} />
          </>
        )}
      </Loaded>
    </>
  );
}
