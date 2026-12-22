import React from 'react';
import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';

/**
 * Semantic Toast component using official booking status tokens.
 */
export function Toast({ message, type = 'success', onClose }) {
  if (!message) return null;

  const icons = {
    error: <AlertCircle size={16} className="text-danger-text shrink-0" />,
    info: <Info size={16} className="text-info-text shrink-0" />,
    warning: <AlertCircle size={16} className="text-warning-text shrink-0" />,
    success: <CheckCircle2 size={16} className="text-success-text shrink-0" />,
  };

  const styles = {
    error: "border-danger-border bg-danger-bg text-danger-text",
    info: "border-info-border bg-info-bg text-info-text",
    warning: "border-warning-border bg-warning-bg text-warning-text",
    success: "border-success-border bg-success-bg text-success-text",
  };

  return (
    <div className={`fixed bottom-6 right-6 z-50 flex items-center gap-3 px-4 py-3 border rounded-xl font-sans text-xs font-semibold animate-fade-in ${styles[type] || styles.success}`}>
      {icons[type] || icons.success}
      <span>{message}</span>
      {onClose && (
        <button
          onClick={onClose}
          className="ml-2 opacity-70 hover:opacity-100 transition-opacity"
        >
          <X size={14} />
        </button>
      )}
    </div>
  );
}

export default Toast;
