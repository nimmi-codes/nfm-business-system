import { api } from '../api.js';
import { Field, FormCard, useForm } from './Form.jsx';
import { useToast } from './Toast.jsx';

export default function CustomerForm({ customer, onSaved, onCancel }) {
  const toast = useToast();
  const form = useForm({
    name: customer?.name ?? '',
    contactPerson: customer?.contactPerson ?? '',
    phone: customer?.phone ?? '',
    address: customer?.address ?? '',
  });

  return (
    <FormCard
      title={customer ? 'Edit customer' : 'New customer'}
      form={form}
      saveLabel="Save Customer"
      onCancel={onCancel}
      onSubmit={async (values) => {
        const saved = await api(customer ? `/customers/${customer._id}` : '/customers', {
          method: customer ? 'PUT' : 'POST',
          body: values,
        });
        toast('Customer saved');
        onSaved(saved);
      }}
    >
      <Field label="Customer name" {...form.bind('name')} />
      <Field label="Contact person" {...form.bind('contactPerson')} />
      <Field label="Phone" type="tel" {...form.bind('phone')} />
      <Field label="Address" {...form.bind('address')} />
    </FormCard>
  );
}
