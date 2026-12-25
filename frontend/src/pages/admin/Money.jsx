import { useState } from 'react';
import EntryForm from '../../components/EntryForm.jsx';
import EntryTable from '../../components/EntryTable.jsx';
import { Field } from '../../components/Form.jsx';
import { Loaded } from '../../components/States.jsx';
import useLoad from '../../components/useLoad.js';
import { rupees, showDate, today } from '../../format.js';

const monthName = (month) =>
  new Date(`${month}-01T00:00:00Z`).toLocaleDateString('en-GB', { month: 'long', year: 'numeric', timeZone: 'UTC' });

export default function Money() {
  const thisMonth = today().slice(0, 7);
  const [picked, setPicked] = useState(thisMonth);
  const [month, setMonth] = useState(thisMonth);
  const [open, setOpen] = useState(null); // { kind, entry }
  const load = useLoad(`/money?month=${month}`);

  // After saving, show the month of the saved record.
  const saved = ({ date }) => {
    setOpen(null);
    const savedMonth = date.slice(0, 7);
    setPicked(savedMonth);
    if (savedMonth === month) load.reload();
    else setMonth(savedMonth);
  };

  return (
    <>
      <div className="page-head">
        <h1>Money</h1>
        <span className="row-actions">
          <button type="button" className="btn btn-primary" onClick={() => setOpen({ kind: 'income' })}>
            Add Income
          </button>
          <button type="button" className="btn" onClick={() => setOpen({ kind: 'expense' })}>
            Add Expense
          </button>
        </span>
      </div>

      {open && (
        <EntryForm
          key={open.entry?._id ?? open.kind}
          kind={open.kind}
          entry={open.entry}
          onCancel={() => setOpen(null)}
          onSaved={saved}
        />
      )}

      <form
        className="month-picker"
        onSubmit={(e) => {
          e.preventDefault();
          if (picked) setMonth(picked);
        }}
      >
        <Field label="Month" type="month" value={picked} onChange={(e) => setPicked(e.target.value)} />
        <button className="btn">Show Month</button>
      </form>

      <Loaded load={load}>
        {(data) => (
          <>
            <h2>{monthName(data.month)}</h2>
            <div className="stats">
              <div className="card stat">
                <span>Money in (income)</span>
                <strong>{rupees(data.incomeCents)}</strong>
              </div>
              <div className="card stat">
                <span>Money out (expenses)</span>
                <strong>{rupees(data.expenseCents)}</strong>
              </div>
              <div className={`card stat ${data.profitCents < 0 ? 'bad' : 'good'}`}>
                <span>{data.profitCents < 0 ? 'Loss' : 'Profit'}</span>
                <strong>{rupees(Math.abs(data.profitCents))}</strong>
              </div>
            </div>

            {data.biggestExpenses.length > 0 && (
              <div className="card">
                <h3>Biggest expenses</h3>
                <ol className="biggest">
                  {data.biggestExpenses.map((e) => (
                    <li key={e._id}>
                      <span>
                        {e.category}
                        {e.note && ` – ${e.note}`} <small>{showDate(e.date)}</small>
                      </span>
                      <strong>{rupees(e.amountCents)}</strong>
                    </li>
                  ))}
                </ol>
              </div>
            )}

            <h2>All records</h2>
            <EntryTable
              entries={data.entries}
              empty="No income or expenses in this month"
              showJob
              onEdit={(entry) => setOpen({ kind: entry.kind, entry })}
              onChanged={load.reload}
            />
          </>
        )}
      </Loaded>
    </>
  );
}
