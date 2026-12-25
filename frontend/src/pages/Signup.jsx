import { Link } from 'react-router-dom';
import { api } from '../api.js';
import { useAuth } from '../auth.jsx';
import { Field, FormCard, useForm } from '../components/Form.jsx';

export default function Signup() {
  const { signIn } = useAuth();
  const form = useForm({ name: '', email: '', password: '', ownerCode: '' });

  return (
    <div className="auth">
      <Link className="brand" to="/">
        NFM
      </Link>
      <FormCard
        title="Sign up"
        form={form}
        saveLabel="Sign up"
        onSubmit={async (values) => signIn(await api('/auth/signup', { method: 'POST', body: values }))}
      >
        <Field label="Name" autoComplete="name" {...form.bind('name')} />
        <Field label="Email" type="email" autoComplete="email" {...form.bind('email')} />
        <Field
          label="Password"
          type="password"
          autoComplete="new-password"
          hint="At least 8 letters or numbers"
          {...form.bind('password')}
        />
        <Field
          label="Owner code (optional)"
          type="password"
          autoComplete="off"
          hint="Staff: leave this empty"
          {...form.bind('ownerCode')}
        />
      </FormCard>
      <p>
        Already have an account? <Link to="/login">Sign in</Link>
      </p>
    </div>
  );
}
