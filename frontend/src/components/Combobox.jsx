import { useId, useState } from 'react';

// A drop-down you can type in to search. "onAdd" puts an "Add new" line at the end.
export default function Combobox({ label, error, value, options, onChange, placeholder, onAdd, addLabel }) {
  const id = useId();
  const [open, setOpen] = useState(false);
  const [typed, setTyped] = useState('');
  const [active, setActive] = useState(0);

  const chosen = options.find(([v]) => v === value)?.[1] ?? '';
  const found = options.filter(([, text]) => text.toLowerCase().includes(typed.trim().toLowerCase()));
  const last = found.length - (onAdd ? 0 : 1);

  const show = () => {
    setTyped('');
    setActive(0);
    setOpen(true);
  };
  const pick = (index) => {
    setOpen(false);
    if (index < found.length) onChange(found[index][0]);
    else if (onAdd) onAdd(typed.trim());
  };

  const onKeyDown = (event) => {
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      if (!open) return show();
      const step = event.key === 'ArrowDown' ? 1 : -1;
      setActive((a) => Math.min(last, Math.max(0, a + step)));
    } else if (event.key === 'Enter' && open) {
      event.preventDefault();
      if (last >= 0) pick(active);
    } else if (event.key === 'Escape' && open) {
      event.preventDefault();
      setOpen(false);
    }
  };

  const option = (index, content, className = '') => (
    <li
      key={index}
      id={`${id}-${index}`}
      role="option"
      aria-selected={index === active}
      className={`${index === active ? 'is-active' : ''} ${className}`}
      // mousedown, so the box does not close before the click is counted
      onMouseDown={(e) => {
        e.preventDefault();
        pick(index);
      }}
      onMouseEnter={() => setActive(index)}
    >
      {content}
    </li>
  );

  return (
    <div className={`field combobox${error ? ' has-error' : ''}`}>
      <label htmlFor={id}>{label}</label>
      <input
        id={id}
        role="combobox"
        aria-expanded={open}
        aria-controls={`${id}-list`}
        aria-activedescendant={open ? `${id}-${active}` : undefined}
        aria-invalid={Boolean(error)}
        autoComplete="off"
        placeholder={open && chosen ? chosen : placeholder}
        value={open ? typed : chosen}
        // Opens on click or typing, not just because the box got focus.
        onFocus={(e) => e.target.select()}
        onClick={() => !open && show()}
        onBlur={() => setOpen(false)}
        onChange={(e) => {
          setTyped(e.target.value);
          setActive(0);
          setOpen(true);
        }}
        onKeyDown={onKeyDown}
      />
      {open && (
        <ul id={`${id}-list`} role="listbox" className="combobox-list">
          {found.map(([, text], i) => option(i, text))}
          {!found.length && (
            <li className="combobox-none" role="presentation">
              No match
            </li>
          )}
          {onAdd && option(found.length, `+ ${addLabel}`, 'combobox-add')}
        </ul>
      )}
      {error && <p className="field-error">{error}</p>}
    </div>
  );
}
