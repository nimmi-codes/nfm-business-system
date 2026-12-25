import { Link } from 'react-router-dom';
import { api } from '../api.js';
import { useAuth } from '../auth.jsx';
import AuthShell from '../components/AuthShell.jsx';
import { Field, FormBody, useForm } from '../components/Form.jsx';

export default function Login() {
  const { signIn } = useAuth();
  const form = useForm({ email: '', password: '' });

  return (
    <AuthShell
      title={
        <>
          Sign <em>in</em>
        </>
      }
      below={
        <>
          New here? <Link to="/signup">Sign up</Link>
        </>
      }
    >
      <FormBody
        form={form}
        saveLabel="Sign in"
        onSubmit={async (values) => signIn(await api('/auth/login', { method: 'POST', body: values }))}
      >
        <Field label="Email" type="email" autoComplete="email" {...form.bind('email')} />
        <Field label="Password" type="password" autoComplete="current-password" {...form.bind('password')} />
      </FormBody>
    </AuthShell>
  );
}
