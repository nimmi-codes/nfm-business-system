import { useId, useState } from 'react';
import Icon from './Icon.jsx';

// A password box with an eye button to show or hide what was typed.
function PasswordInput({ label, ...props }) {
  const [shown, setShown] = useState(false);
  const what = label.replace(' (optional)', '').toLowerCase();
  return (
    <div className="password">
      <input
        {...props}
        type={shown ? 'text' : 'password'}
        autoCapitalize="none"
        autoCorrect="off"
        spellCheck={false}
      />
      <button
        type="button"
        className="password-toggle"
        aria-label={`${shown ? 'Hide' : 'Show'} ${what}`}
        onClick={() => setShown(!shown)}
      >
        <Icon name={shown ? 'eyeOff' : 'eye'} />
      </button>
    </div>
  );
}

// Keeps what was typed, and the error beside each wrong field.
export function useForm(initial) {
  const [values, setValues] = useState(initial);
  const [errors, setErrors] = useState({});
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);

  const set = (name, value) => {
    setValues((v) => ({ ...v, [name]: value }));
    setErrors((e) => ({ ...e, [name]: undefined }));
  };

  const bind = (name) => ({
    name,
    value: values[name],
    error: errors[name],
    onChange: (e) => set(name, e.target.value),
  });

  const submit = (action) => async (event) => {
    event.preventDefault();
    setBusy(true);
    setMessage('');
    setErrors({});
    try {
      await action(values);
    } catch (err) {
      setErrors(err.errors ?? {});
      setMessage(err.message);
    } finally {
      setBusy(false);
    }
  };

  return { values, errors, message, busy, set, bind, submit };
}

export function Field({ label, error, as = 'input', options, placeholder, hint, className = '', ...props }) {
  const id = useId();
  const Control = as;
  return (
    <div className={`field ${className}${error ? ' has-error' : ''}`}>
      <label htmlFor={id}>{label}</label>
      {as === 'select' ? (
        <select id={id} aria-invalid={Boolean(error)} {...props}>
          {placeholder !== undefined && <option value="">{placeholder}</option>}
          {options.map((o) => {
            const [value, text] = Array.isArray(o) ? o : [o, o];
            return (
              <option key={value} value={value}>
                {text}
              </option>
            );
          })}
        </select>
      ) : props.type === 'password' ? (
        <PasswordInput id={id} label={label} aria-invalid={Boolean(error)} placeholder={placeholder} {...props} />
      ) : (
        <Control id={id} aria-invalid={Boolean(error)} placeholder={placeholder} {...props} />
      )}
      {hint && <small>{hint}</small>}
      {error && <p className="field-error">{error}</p>}
    </div>
  );
}

// The title comes from the glass card or modal around the form.
export function FormBody({ form, onSubmit, onCancel, saveLabel, children }) {
  return (
    <form className="form" onSubmit={form.submit(onSubmit)} noValidate>
      {form.message && (
        <div className="alert alert-error" role="alert">
          {form.message}
        </div>
      )}
      <div className="grid">{children}</div>
      <div className="actions">
        <button className="btn btn-primary" disabled={form.busy}>
          {form.busy ? 'Saving…' : saveLabel}
        </button>
        {onCancel && (
          <button type="button" className="btn" onClick={onCancel}>
            Cancel
          </button>
        )}
      </div>
    </form>
  );
}
