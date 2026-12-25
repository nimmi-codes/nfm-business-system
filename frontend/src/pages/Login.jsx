import { Link } from 'react-router-dom';
import { api } from '../api.js';
import { useAuth } from '../auth.jsx';
import { Field, FormCard, useForm } from '../components/Form.jsx';

export default function Login() {
  const { signIn } = useAuth();
  const form = useForm({ email: '', password: '' });

  return (
    <div className="auth">
      <Link className="brand" to="/">
        NFM
      </Link>
      <FormCard
        title="Sign in"
        form={form}
        saveLabel="Sign in"
        onSubmit={async (values) => signIn(await api('/auth/login', { method: 'POST', body: values }))}
      >
        <Field label="Email" type="email" autoComplete="email" {...form.bind('email')} />
        <Field label="Password" type="password" autoComplete="current-password" {...form.bind('password')} />
      </FormCard>
      <p>
        New here? <Link to="/signup">Sign up</Link>
      </p>
    </div>
  );
}
