import React from 'react';
import { CheckCircle, AlertTriangle, XCircle, X } from 'lucide-react';
import { useToast } from '../hooks';
import type { ToastMessage } from '../contexts/ToastContext';

export const ToastContainer: React.FC = () => {
    const { toasts, removeToast } = useToast();

    if (toasts.length === 0) return null;

    return (
        <div className="fixed top-4 right-4 z-50 flex flex-col gap-2 w-full max-w-sm pointer-events-none">
            {toasts.map((toast: ToastMessage) => (
                <div
                    key={toast.id}
                    className={`flex items-start gap-3 p-4 rounded-lg shadow-lg border pointer-events-auto transform transition-all duration-300 ${toast.variant === 'success'
                        ? 'bg-green-50 border-green-200 text-green-800'
                        : toast.variant === 'error'
                            ? 'bg-red-50 border-red-200 text-red-800'
                            : 'bg-yellow-50 border-yellow-200 text-yellow-800'
                        }`}
                >
                    {toast.variant === 'success' && <CheckCircle className="w-5 h-5 flex-shrink-0 text-green-500" />}
                    {toast.variant === 'error' && <XCircle className="w-5 h-5 flex-shrink-0 text-red-500" />}
                    {toast.variant === 'warning' && <AlertTriangle className="w-5 h-5 flex-shrink-0 text-yellow-500" />}

                    <div className="flex-1">
                        <p className="text-sm font-bold leading-tight">{toast.message}</p>
                        {toast.actionLabel && toast.onClick && (
                            <button
                                onClick={() => {
                                    toast.onClick?.();
                                    removeToast(toast.id);
                                }}
                                className={`mt-2 px-3 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-widest transition-all shadow-sm ${toast.variant === 'error'
                                    ? 'bg-red-600 text-white hover:bg-red-700'
                                    : 'bg-white text-gray-900 hover:bg-gray-50'
                                    }`}
                            >
                                {toast.actionLabel}
                            </button>
                        )}
                    </div>

                    <button
                        onClick={() => removeToast(toast.id)}
                        className="text-gray-400 hover:text-gray-600 focus:outline-none"
                    >
                        <X className="w-5 h-5" />
                    </button>
                </div>
            ))}
        </div>
    );
};
