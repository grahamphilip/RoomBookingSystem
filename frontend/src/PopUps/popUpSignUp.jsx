import React from 'react';
import { CheckCircle2, AlertCircle, X } from 'lucide-react';

function PopUp({ isOpen, onClose, type = 'success', title, message }) {
  if (!isOpen) return null;

  const isSuccess = type === 'success';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-text-900/50 animate-in fade-in duration-300">
      <div className="bg-surface-0 rounded-3xl p-8 max-w-sm w-full transform animate-in zoom-in slide-in-from-bottom-8 duration-300 text-center border border-border-200 relative">

        {/* Close button in top right corner */}
        <button onClick={onClose} className="absolute top-4 right-4 text-text-500 hover:text-text-900 transition-colors">
          <X size={20} />
        </button>

        {/* Dynamic Icon Section */}
        <div className={`mx-auto flex items-center justify-center h-20 w-20 rounded-full mb-6 border ${
          isSuccess ? 'bg-success-bg text-success-text border-success-border' : 'bg-danger-bg text-danger-text border-danger-border'
        }`}>
          {isSuccess ? <CheckCircle2 size={40} /> : <AlertCircle size={40} />}
        </div>

        <h3 className="text-2xl font-bold text-text-900 mb-2 tracking-tight">
          {title || (isSuccess ? 'Success!' : 'Something went wrong')}
        </h3>

        <p className="text-text-500 mb-8 leading-relaxed">
          {message}
        </p>

        <button
          onClick={onClose}
          className={`w-full py-4 px-4 font-bold rounded-xl transition-all active:scale-95 ${
            isSuccess ? 'bg-brand-600 hover:bg-brand-700' : 'bg-danger-text hover:bg-danger-text/90'
          } text-white`}
        >
          {isSuccess ? 'Continue' : 'Try Again'}
        </button>
      </div>
    </div>
  );
}

export default PopUp;
