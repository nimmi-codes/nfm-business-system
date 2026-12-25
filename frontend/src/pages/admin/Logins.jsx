import { useState } from 'react';
import { api } from '../../api.js';
import Badge from '../../components/Badge.jsx';
import { useConfirm } from '../../components/Confirm.jsx';
import { Field, FormBody, useForm } from '../../components/Form.jsx';
import Modal from '../../components/Modal.jsx';
import { PageHeader, Section } from '../../components/Page.jsx';
import { Loaded } from '../../components/States.jsx';
import Table from '../../components/Table.jsx';
import { useToast } from '../../components/Toast.jsx';
import useDelete from '../../components/useDelete.js';
import useLoad from '../../components/useLoad.js';
import { showDate, today } from '../../format.js';

const ROLE_NAMES = { owner: 'Owner', office_staff: 'Office staff', staff: 'Staff' };
const NEW = 'new';

// Links a waiting account to a staff record.
function ApproveForm({ account, freeStaff, onDone, onCancel }) {
  const form = useForm({ staffId: freeStaff.length ? '' : NEW, name: account.name, phone: '', startDate: today() });
  const isNew = form.values.staffId === NEW;

  return (
    <FormBody
      form={form}
      saveLabel="Approve"
      onCancel={onCancel}
      onSubmit={async ({ staffId, name, phone, startDate }) => {
        await api(`/users/${account.id}/approve`, {
          method: 'POST',
          body: staffId === NEW ? { newStaff: { name, phone, startDate } } : { staffId },
        });
        onDone('Account approved');
      }}
    >
      <Field
        label="Staff record"
        as="select"
        placeholder="Choose one"
        options={[...freeStaff.map((s) => [s._id, s.name]), [NEW, 'Make a new staff record']]}
        {...form.bind('staffId')}
      />
      {isNew && (
        <>
          <Field label="Staff name" {...form.bind('name')} />
          <Field label="Phone" type="tel" {...form.bind('phone')} />
          <Field label="Start date" type="date" {...form.bind('startDate')} />
        </>
      )}
    </FormBody>
  );
}

function StaffForm({ onDone, onCancel }) {
  const form = useForm({ name: '', phone: '', startDate: today() });
  return (
    <FormBody
      form={form}
      saveLabel="Save Staff"
      onCancel={onCancel}
      onSubmit={async (values) => {
        await api('/staff', { method: 'POST', body: values });
        onDone('Staff saved');
      }}
    >
      <Field label="Name" {...form.bind('name')} />
      <Field label="Phone" type="tel" {...form.bind('phone')} />
      <Field label="Start date" type="date" {...form.bind('startDate')} />
    </FormBody>
  );
}

export default function Logins() {
  const users = useLoad('/users');
  const staff = useLoad('/staff');
  const [approving, setApproving] = useState(null);
  const [addingStaff, setAddingStaff] = useState(false);
  const toast = useToast();
  const remove = useDelete();
  const ask = useConfirm();

  const reload = () => {
    users.reload();
    staff.reload();
  };
  const done = (message) => {
    setApproving(null);
    setAddingStaff(false);
    toast(message);
    reload();
  };

  const changeRole = async (account) => {
    const role = account.role === 'staff' ? 'office_staff' : 'staff';
    const message = `Make ${account.name} ${ROLE_NAMES[role].toLowerCase()}?`;
    if (!(await ask({ message, yes: 'Change Role' }))) return;
    try {
      await api(`/users/${account.id}/role`, { method: 'PATCH', body: { role } });
      done('Role changed');
    } catch (err) {
      toast(err.message, true);
    }
  };

  return (
    <>
      <PageHeader
        chip="Owner only"
        title={
          <>
            Who can <em>sign in</em>
          </>
        }
      />
      <Loaded load={users}>
        {(accounts) => (
          <Loaded load={staff}>
            {(staffList) => (
              <>
                <Modal
                  open={Boolean(approving)}
                  title={approving ? `Approve ${approving.name} (${approving.email})` : ''}
                  onClose={() => setApproving(null)}
                >
                  {approving && (
                    <ApproveForm
                      account={approving}
                      freeStaff={staffList.filter((s) => !accounts.some((a) => a.staffId === s._id))}
                      onDone={done}
                      onCancel={() => setApproving(null)}
                    />
                  )}
                </Modal>
                <Table
                  empty="No accounts yet"
                  rowKey="id"
                  rows={accounts}
                  columns={[
                    { label: 'Name', render: (a) => a.name },
                    { label: 'Email', render: (a) => a.email },
                    {
                      label: 'Role',
                      render: (a) => <Badge value={a.approved ? ROLE_NAMES[a.role] : 'Waiting for approval'} />,
                    },
                    { label: 'Staff record', render: (a) => a.staffName ?? '—' },
                    {
                      label: 'Change',
                      render: (a) =>
                        a.role === 'owner' ? (
                          '—'
                        ) : (
                          <span className="row-actions">
                            {a.approved ? (
                              <button type="button" className="btn btn-small" onClick={() => changeRole(a)}>
                                Change Role
                              </button>
                            ) : (
                              <button type="button" className="btn btn-small btn-primary" onClick={() => setApproving(a)}>
                                Approve
                              </button>
                            )}
                            <button
                              type="button"
                              className="btn btn-small btn-danger"
                              onClick={() => remove(`/users/${a.id}`, reload)}
                            >
                              Delete
                            </button>
                          </span>
                        ),
                    },
                  ]}
                />

                <Section
                  title="Staff records"
                  actions={
                    <button type="button" className="btn" onClick={() => setAddingStaff(true)}>
                      Add Staff
                    </button>
                  }
                >
                  <Modal open={addingStaff} title="New staff record" onClose={() => setAddingStaff(false)}>
                    <StaffForm onDone={done} onCancel={() => setAddingStaff(false)} />
                  </Modal>
                  <Table
                    empty="No staff yet"
                    rows={staffList}
                    columns={[
                      { label: 'Name', render: (s) => s.name },
                      { label: 'Phone', render: (s) => s.phone || '—' },
                      { label: 'Start date', render: (s) => showDate(s.startDate) },
                    ]}
                  />
                </Section>
              </>
            )}
          </Loaded>
        )}
      </Loaded>
    </>
  );
}
