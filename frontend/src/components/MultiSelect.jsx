import { useId, useState } from 'react';
import Icon from './Icon.jsx';

// A drop-down with search where more than one can be chosen.
export default function MultiSelect({ label, error, values, options, onChange, placeholder, empty }) {
  const id = useId();
  const [open, setOpen] = useState(false);
  const [typed, setTyped] = useState('');
  const [active, setActive] = useState(0);
  const found = options.filter(([, text]) => text.toLowerCase().includes(typed.trim().toLowerCase()));

  const toggle = (value) => {
    onChange(values.includes(value) ? values.filter((v) => v !== value) : [...values, value]);
    setTyped('');
  };

  const onKeyDown = (event) => {
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      if (!open) return setOpen(true);
      const step = event.key === 'ArrowDown' ? 1 : -1;
      setActive((a) => Math.min(found.length - 1, Math.max(0, a + step)));
    } else if (event.key === 'Enter' && open) {
      event.preventDefault();
      if (found[active]) toggle(found[active][0]);
    } else if (event.key === 'Escape' && open) {
      event.preventDefault();
      setOpen(false);
    }
  };

  return (
    <div className={`field combobox wide${error ? ' has-error' : ''}`}>
      <label htmlFor={id}>{label}</label>
      {values.length > 0 && (
        <ul className="chosen">
          {values.map((value) => {
            const name = options.find(([v]) => v === value)?.[1] ?? 'Unknown';
            return (
              <li key={value}>
                {name}
                <button type="button" aria-label={`Remove ${name}`} onClick={() => toggle(value)}>
                  <Icon name="close" />
                </button>
              </li>
            );
          })}
        </ul>
      )}
      <div className="combobox-box">
        <input
          id={id}
          role="combobox"
          aria-expanded={open}
          aria-controls={`${id}-list`}
          aria-activedescendant={open && found[active] ? `${id}-${active}` : undefined}
          aria-invalid={Boolean(error)}
          autoComplete="off"
          placeholder={placeholder}
          value={typed}
          onClick={() => setOpen(true)}
          onBlur={() => setOpen(false)}
          onChange={(e) => {
            setTyped(e.target.value);
            setActive(0);
            setOpen(true);
          }}
          onKeyDown={onKeyDown}
        />
        {open && (
          <ul id={`${id}-list`} role="listbox" aria-multiselectable="true" className="combobox-list">
            {found.map(([value, text], i) => (
              <li
                key={value}
                id={`${id}-${i}`}
                role="option"
                aria-selected={values.includes(value)}
                className={i === active ? 'is-active' : ''}
                // mousedown, so the box does not close before the click is counted
                onMouseDown={(e) => {
                  e.preventDefault();
                  toggle(value);
                }}
                onMouseEnter={() => setActive(i)}
              >
                <span className="tick">{values.includes(value) && <Icon name="check" />}</span>
                {text}
              </li>
            ))}
            {!found.length && (
              <li className="combobox-none" role="presentation">
                {options.length ? 'No match' : empty}
              </li>
            )}
          </ul>
        )}
      </div>
      {error && <p className="field-error">{error}</p>}
    </div>
  );
}
