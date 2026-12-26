import { useState } from 'react';
import EntryForm, { entryTitle } from '../../components/EntryForm.jsx';
import EntryTable from '../../components/EntryTable.jsx';
import { Field } from '../../components/Form.jsx';
import Modal from '../../components/Modal.jsx';
import { PageHeader, Section, StatCard } from '../../components/Page.jsx';
import { Loaded } from '../../components/States.jsx';
import useLoad from '../../components/useLoad.js';
import { categoryName, rupees, showDate, today } from '../../format.js';

const monthName = (month) =>
  new Date(`${month}-01T00:00:00Z`).toLocaleDateString('en-GB', { month: 'long', year: 'numeric', timeZone: 'UTC' });

export default function Money() {
  const thisMonth = today().slice(0, 7);
  const [picked, setPicked] = useState(thisMonth);
  const [month, setMonth] = useState(thisMonth);
  const [open, setOpen] = useState(null); // { kind, entry }
  const load = useLoad(`/money?month=${month}`, { keep: true });
  const close = () => setOpen(null);

  // After saving, show the month of the saved record.
  const saved = ({ date }) => {
    close();
    const savedMonth = date.slice(0, 7);
    setPicked(savedMonth);
    if (savedMonth === month) load.reload();
    else setMonth(savedMonth);
  };

  return (
    <>
      <PageHeader
        chip="Management"
        title={
          <>
            <em>Finance</em>
          </>
        }
        actions={
          <>
            <button type="button" className="btn btn-primary" onClick={() => setOpen({ kind: 'income' })}>
              Add Income
            </button>
            <button type="button" className="btn" onClick={() => setOpen({ kind: 'expense' })}>
              Add Expense
            </button>
          </>
        }
      />

      <Modal open={Boolean(open)} title={entryTitle(open)} onClose={close}>
        {open && <EntryForm kind={open.kind} entry={open.entry} onCancel={close} onSaved={saved} />}
      </Modal>

      <form
        className="glass searchbar month-picker"
        onSubmit={(e) => {
          e.preventDefault();
          if (picked) setMonth(picked);
        }}
      >
        <Field label="Month" type="month" value={picked} onChange={(e) => setPicked(e.target.value)} />
        <button className="btn btn-primary btn-small">Show Month</button>
      </form>

      <Loaded load={load}>
        {(data) => {
          const table = (kind, empty) => (
            <EntryTable
              entries={data.entries.filter((e) => e.kind === kind)}
              empty={empty}
              showJob
              showKind={false}
              onEdit={(entry) => setOpen({ kind: entry.kind, entry })}
              onChanged={load.reload}
            />
          );
          return (
            <>
              <h2>{monthName(data.month)}</h2>
              <div className="stats">
                <StatCard label="Money in (income)" value={rupees(data.incomeCents)} />
                <StatCard label="Money out (expenses)" value={rupees(data.expenseCents)} />
                <StatCard
                  label={data.profitCents < 0 ? 'Loss' : 'Profit'}
                  value={rupees(Math.abs(data.profitCents))}
                  tone={data.profitCents < 0 ? 'bad' : 'good'}
                />
              </div>

              {data.biggestExpenses.length > 0 && (
                <div className="glass glass-dark card">
                  <h3>Biggest expenses</h3>
                  <ol className="biggest">
                    {data.biggestExpenses.map((e) => (
                      <li key={e._id}>
                        <span>
                          {categoryName(e.category)}
                          {e.note && ` – ${e.note}`} <small>{showDate(e.date)}</small>
                        </span>
                        <strong>{rupees(e.amountCents)}</strong>
                      </li>
                    ))}
                  </ol>
                </div>
              )}

              <Section title="Income">{table('income', 'No income in this month')}</Section>
              <Section title="Expenses">{table('expense', 'No expenses in this month')}</Section>
            </>
          );
        }}
      </Loaded>
    </>
  );
}
