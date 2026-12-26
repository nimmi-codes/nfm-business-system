import { useEffect, useId, useRef } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import Icon from './Icon.jsx';

let openCount = 0;
const FOCUSABLE = 'input:not([disabled]), select:not([disabled]), textarea, button:not([disabled]), a[href]';

// Everything behind the modal cannot be clicked or tabbed to while it is open.
function Panel({ title, onClose, full, small, children }) {
  const ref = useRef(null);
  const titleId = useId();
  const reduced = useReducedMotion();
  const close = useRef(onClose);
  close.current = onClose;

  useEffect(() => {
    const opener = document.activeElement;
    const root = document.getElementById('root');
    openCount += 1;
    root.inert = true;
    document.body.style.overflow = 'hidden';
    const panel = ref.current;
    (panel.querySelector('[data-autofocus]') ?? panel).focus();

    const onKey = (event) => {
      // In an open drop-down, Escape closes the drop-down only.
      if (event.key === 'Escape' && event.target.getAttribute('aria-expanded') !== 'true') close.current();
      if (event.key !== 'Tab') return;
      const items = [...panel.querySelectorAll(FOCUSABLE)];
      if (!items.length) return;
      const first = items[0];
      const last = items[items.length - 1];
      if (event.shiftKey && (document.activeElement === first || document.activeElement === panel)) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };
    panel.addEventListener('keydown', onKey);

    return () => {
      panel.removeEventListener('keydown', onKey);
      openCount -= 1;
      if (!openCount) {
        root.inert = false;
        document.body.style.overflow = '';
      }
      opener?.focus?.();
    };
  }, []);

  const duration = reduced ? 0 : 0.22;
  return (
    <motion.div
      className={`modal-backdrop${full ? ' modal-full' : ''}`}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration }}
    >
      <motion.div
        ref={ref}
        className={`glass glass-dark modal${small ? ' modal-small' : ''}`}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        initial={reduced ? false : { y: 24, scale: 0.98 }}
        animate={{ y: 0, scale: 1 }}
        exit={reduced ? {} : { y: 16, scale: 0.98 }}
        transition={{ duration }}
      >
        <div className="modal-head">
          <h2 id={titleId}>{title}</h2>
          <button type="button" className="icon-btn" aria-label="Close" onClick={onClose}>
            <Icon name="close" />
          </button>
        </div>
        {children}
      </motion.div>
    </motion.div>
  );
}

// "full" fills the screen, for long forms.
export default function Modal({ open, ...props }) {
  return createPortal(<AnimatePresence>{open && <Panel key="panel" {...props} />}</AnimatePresence>, document.body);
}
