import { createContext, useCallback, useContext, useRef, useState } from 'react';

const ToastContext = createContext(null);

// Short success and error messages that disappear on their own
export function ToastProvider({ children }) {
  const [toast, setToast] = useState(null);
  const timer = useRef(null);

  // useCallback keeps the same function between renders, so effects can depend on it
  const showToast = useCallback((message, type = 'success') => {
    clearTimeout(timer.current);
    setToast({ message, type });
    timer.current = setTimeout(() => setToast(null), 4000);
  }, []);

  return (
    <ToastContext.Provider value={showToast}>
      {children}
      {/* aria-live makes screen readers announce new messages */}
      <div className="toast-region fixed right-4 bottom-4 left-4 flex justify-end pointer-events-none" aria-live="polite">
        {toast && <div className={`font-mono text-mono-sm px-gutter-md py-gutter-sm rounded-sm ${toast.type === 'error' ? 'bg-light-error-container text-light-on-error-container' : 'bg-accent-container text-on-accent-container'}`}>
            {toast.message}
          </div>}
      </div>
    </ToastContext.Provider>
  );
}

export const useToast = () => useContext(ToastContext);
