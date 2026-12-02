import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { CircleHelp, TriangleAlert } from 'lucide-react';

// A themed replacement for window.confirm.
//   const confirm = useConfirm();
//   if (!(await confirm({ title, message, confirmText, cancelText, danger }))) return;
const ConfirmContext = createContext(null);

export function useConfirm() {
  const fn = useContext(ConfirmContext);
  if (!fn) throw new Error('useConfirm must be used inside <ConfirmProvider>');
  return fn;
}

export function ConfirmProvider({ children }) {
  const [dialog, setDialog] = useState(null); // { options, resolve }
  const current = useRef(null);

  const confirm = useCallback(
    (options) =>
      new Promise((resolve) => {
        // A new question while one is open counts as "no" for the old one
        current.current?.(false);
        current.current = resolve;
        setDialog({ options: typeof options === 'string' ? { message: options } : options, resolve });
      }),
    []
  );

  const close = useCallback((answer) => {
    current.current?.(answer);
    current.current = null;
    setDialog(null);
  }, []);

  return (
    <ConfirmContext.Provider value={confirm}>
      {children}
      {dialog && createPortal(<Dialog {...dialog.options} onAnswer={close} />, document.body)}
    </ConfirmContext.Provider>
  );
}

function Dialog({ title = 'Are you sure?', message, confirmText = 'Yes', cancelText = 'Go Back', danger = false, onAnswer }) {
  const confirmBtn = useRef(null);
  const Icon = danger ? TriangleAlert : CircleHelp;

  useEffect(() => {
    const previous = document.activeElement;
    confirmBtn.current?.focus();
    const onKey = (e) => e.key === 'Escape' && onAnswer(false);
    document.addEventListener('keydown', onKey);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = overflow;
      previous?.focus?.();
    };
  }, [onAnswer]);

  return (
    <div className="fixed inset-0 z-[3000] flex items-center justify-center bg-ink/50 p-4 backdrop-blur-sm" onMouseDown={(e) => e.target === e.currentTarget && onAnswer(false)}>
      <div role="alertdialog" aria-modal="true" aria-labelledby="confirm-title" aria-describedby="confirm-text"
        className="animate-modal-in w-full max-w-sm overflow-hidden rounded-[2rem] bg-white shadow-2xl">
        <div className={`h-1.5 ${danger ? 'bg-gradient-to-r from-brand to-rose-700' : 'bg-gradient-to-r from-brand to-mint-dark'}`} />
        <div className="p-6 text-center">
          <span className={`mx-auto flex h-14 w-14 items-center justify-center rounded-full ${danger ? 'bg-brand-light text-brand' : 'bg-mint text-mint-dark'}`}>
            <Icon size={26} />
          </span>
          <h2 id="confirm-title" className="mt-4 text-xl font-extrabold">{title}</h2>
          {message && <p id="confirm-text" className="mt-2 text-sm text-gray-600">{message}</p>}
          <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row">
            <button type="button" onClick={() => onAnswer(false)}
              className="flex-1 rounded-full bg-lavender py-3 text-sm font-bold hover:bg-brand-light">
              {cancelText}
            </button>
            <button type="button" ref={confirmBtn} onClick={() => onAnswer(true)}
              className="flex-1 rounded-full bg-brand py-3 text-sm font-bold text-white shadow-lg shadow-brand/30 hover:bg-brand-dark">
              {confirmText}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
