import { createContext, useCallback, useContext, useRef, useState } from 'react';
import Modal from './Modal.jsx';

const ConfirmContext = createContext(null);
export const useConfirm = () => useContext(ConfirmContext);

// A glass "are you sure?" box. ask() gives true for yes and false for Cancel.
export function ConfirmProvider({ children }) {
  const [question, setQuestion] = useState(null);
  const answer = useRef(null);

  const ask = useCallback(
    (options) =>
      new Promise((resolve) => {
        answer.current = resolve;
        setQuestion(options);
      }),
    [],
  );

  const close = (value) => {
    setQuestion(null);
    answer.current?.(value);
    answer.current = null;
  };

  return (
    <ConfirmContext.Provider value={ask}>
      {children}
      <Modal open={Boolean(question)} title="Please confirm" small onClose={() => close(false)}>
        {question && (
          <>
            <p>{question.message}</p>
            <div className="actions">
              <button
                type="button"
                className={`btn ${question.danger ? 'btn-danger-solid' : 'btn-primary'}`}
                onClick={() => close(true)}
              >
                {question.yes}
              </button>
              <button type="button" className="btn" data-autofocus onClick={() => close(false)}>
                Cancel
              </button>
            </div>
          </>
        )}
      </Modal>
    </ConfirmContext.Provider>
  );
}
