import React from 'react';

const ErrorPopup = ({ title = "Something went wrong", message, isOpen, onClose }) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-text-900/50 p-4">
      <div className="relative w-full max-w-sm rounded-xl bg-surface-0 p-6 border border-border-200 border-l-4 border-l-danger-text">
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-3 right-3 text-text-500 hover:text-text-900 transition-colors"
        >
          <span className="text-2xl leading-none">&times;</span>
        </button>

        <div className="flex flex-col gap-2">
          <h3 className="text-lg font-bold text-danger-text">{title}</h3>
          <p className="text-text-700 whitespace-pre-line text-sm">{message}</p>

          <button
            onClick={onClose}
            className="mt-4 rounded-lg bg-danger-bg border border-danger-border px-4 py-2 text-sm font-semibold text-danger-text hover:bg-danger-text hover:text-white transition-colors"
          >
            Dismiss
          </button>
        </div>
      </div>
    </div>
  );
};

export default ErrorPopup;
