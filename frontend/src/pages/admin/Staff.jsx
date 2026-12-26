import { useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../../api.js';
import { Field, FormBody, useForm } from '../../components/Form.jsx';
import Modal from '../../components/Modal.jsx';
import { PageHeader } from '../../components/Page.jsx';
import { Loaded } from '../../components/States.jsx';
import Table from '../../components/Table.jsx';
import { useToast } from '../../components/Toast.jsx';
import useLoad from '../../components/useLoad.js';
import { showDate, today } from '../../format.js';

function StaffForm({ onSaved, onCancel }) {
  const form = useForm({ name: '', phone: '', startDate: today() });
  return (
    <FormBody
      form={form}
      saveLabel="Save Staff"
      onCancel={onCancel}
      onSubmit={async (values) => {
        await api('/staff', { method: 'POST', body: values });
        onSaved();
      }}
    >
      <Field label="Name" {...form.bind('name')} />
      <Field label="Phone" type="tel" {...form.bind('phone')} />
      <Field label="Start date" type="date" {...form.bind('startDate')} />
    </FormBody>
  );
}

export default function Staff() {
  const staff = useLoad('/staff', { keep: true });
  const [adding, setAdding] = useState(false);
  const toast = useToast();

  return (
    <>
      <PageHeader
        chip="Management"
        title={
          <>
            Your <em>staff</em>
          </>
        }
        actions={
          <>
            <Link className="btn" to="/app">
              Staff Portal
            </Link>
            <button type="button" className="btn btn-primary" onClick={() => setAdding(true)}>
              Add Staff
            </button>
          </>
        }
      />

      <Modal open={adding} title="New staff record" onClose={() => setAdding(false)}>
        <StaffForm
          onCancel={() => setAdding(false)}
          onSaved={() => {
            setAdding(false);
            toast('Staff saved');
            staff.reload();
          }}
        />
      </Modal>

      <Loaded load={staff}>
        {(list) => (
          <Table
            empty="No staff yet"
            rows={list}
            columns={[
              { label: 'Name', render: (s) => s.name },
              { label: 'Phone', render: (s) => s.phone || '—' },
              { label: 'Start date', render: (s) => showDate(s.startDate) },
            ]}
          />
        )}
      </Loaded>
    </>
  );
}
