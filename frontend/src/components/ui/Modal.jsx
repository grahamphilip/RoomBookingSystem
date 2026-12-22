import React, { useEffect } from 'react';
import { X } from 'lucide-react';

/**
 * Reusable Modal component with crisp white surface and sage-tinted borders.
 */
export function Modal({
  isOpen,
  onClose,
  title,
  subtitle,
  children,
  maxWidth = 'max-w-md', //'max-w-sm' |'max-w-md' |'max-w-lg' |'max-w-xl' |'max-w-2xl'
  className = ''
}) {
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && isOpen) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-text-900/50 animate-fade-in ">
      <div
        className="fixed inset-0"
        onClick={onClose}
        aria-hidden="true"
      />
      <div className={`relative w-full ${maxWidth} bg-surface-0 border border-border-200 rounded-2xl overflow-hidden z-10 ${className}`}>

        {/* Header */}
        <div className="flex items-start justify-between p-5 border-b border-border-200 bg-surface-50">
          <div>
            {title && (
              <h3 className="text-lg font-semibold text-text-900 tracking-tight">
                {title}
              </h3>
            )}
            {subtitle && (
              <p className="text-xs font-sans text-text-500 mt-0.5">
                {subtitle}
              </p>
            )}
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-text-500 hover:text-text-900 hover:bg-surface-100 rounded-lg transition-colors"
            aria-label="Close dialog"
          >
            <X size={18} />
          </button>
        </div>

        {/* Content Body */}
        <div className="p-5 max-h-[80vh] overflow-y-auto">
          {children}
        </div>
      </div>
    </div>
  );
}

export default Modal;
