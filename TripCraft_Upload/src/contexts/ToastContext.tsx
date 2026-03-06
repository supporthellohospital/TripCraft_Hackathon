import React, { createContext, useState, useCallback, ReactNode } from 'react';

export type ToastVariant = 'success' | 'error' | 'warning';

export interface ToastMessage {
  id: string;
  message: string;
  variant: ToastVariant;
  onClick?: () => void;
  actionLabel?: string;
}

interface ToastContextType {
  toasts: ToastMessage[];
  addToast: (message: string, variant: ToastVariant, actionLabel?: string, onClick?: () => void) => void;
  removeToast: (id: string) => void;
}

export const ToastContext = createContext<ToastContextType | undefined>(undefined);

export const ToastProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const removeToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((toast) => toast.id !== id));
  }, []);

  const addToast = useCallback((message: string, variant: ToastVariant, actionLabel?: string, onClick?: () => void) => {
    const id = Math.random().toString(36).substring(2, 9);
    setToasts((prev) => [...prev, { id, message, variant, actionLabel, onClick }]);

    // Auto-dismiss after 4 seconds unless it's an error with a retry action
    if (!(variant === 'error' && actionLabel)) {
      setTimeout(() => {
        removeToast(id);
      }, 5000);
    }
  }, [removeToast]);

  return (
    <ToastContext.Provider value={{ toasts, addToast, removeToast }}>
      {children}
    </ToastContext.Provider>
  );
};
