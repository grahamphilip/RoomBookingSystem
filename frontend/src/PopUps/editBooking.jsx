import React, { useState, useEffect } from 'react';
import { X, BookOpen, AlignLeft, Trash2, Calendar, Clock } from 'lucide-react';
import fetchData from '../DAL/FetchData';
import ErrorPopup from './ErrorPopUp';
import {
  validateBookingTitle,
  validateBookingDescription,
  validateId
} from '../lib/validation';

const INPUT_STYLE = `
  w-full pl-10 pr-3.5 py-2.5 bg-surface-0 border border-border-200 hover:border-border-300
  rounded-lg focus:border-brand-500
  outline-none transition-all duration-150 text-sm
  text-text-900 placeholder:text-text-500
`;

const LABEL_STYLE = "block text-xs font-semibold text-text-700 mb-1.5";

function PopUp({ isOpen, onClose, type = 'success', title = '', BookingID, description = '', bookingDate = '', timeDuration = '' }) {
  const isSuccess = type === 'success';
  const [stateDescription, setDescription] = useState(description);
  const [bookingTitle, setTitle] = useState(title);
  const [errorPopUp, setErrorPopup] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  useEffect(() => {
    if (isOpen) {
      setTitle(title || '');
      setDescription(description || '');
      setErrorPopup(false);
      setErrorMessage('');
    }
  }, [isOpen, title, description]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-text-900/45">
      <div className="bg-surface-0 rounded-2xl max-w-md w-full border border-border-200 overflow-hidden animate-slide-up">
        {/* Header */}
        <div className="px-6 py-4 border-b border-brand-700 flex items-center justify-between bg-brand-600 text-white">
          <div>
            <h3 className="text-lg font-bold text-white tracking-tight">
              Edit Booking
            </h3>
            {(bookingDate || timeDuration) && (
              <div className="flex items-center gap-3 mt-1 text-xs font-medium text-brand-200">
                {bookingDate && (
                  <span className="inline-flex items-center gap-1">
                    <Calendar size={12} />
                    {bookingDate}
                  </span>
                )}
                {timeDuration && (
                  <span className="inline-flex items-center gap-1">
                    <Clock size={12} />
                    {timeDuration}
                  </span>
                )}
              </div>
            )}
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-white/15 transition-colors text-brand-200 hover:text-white"
            aria-label="Close"
          >
            <X size={18} />
          </button>
        </div>

        {/* Form Body */}
        <div className="p-6 space-y-5">
          <div>
            <label className={LABEL_STYLE}>Booking Title</label>
            <div className="relative group">
              <div className="absolute left-3.5 top-1/2 -translate-y-1/2 text-text-500 group-focus-within:text-brand-500 transition-colors">
                <BookOpen size={16} />
              </div>
              <input
                type="text"
                required
                maxLength={100}
                className={INPUT_STYLE}
                value={bookingTitle}
                onChange={(e) => setTitle(e.target.value)}
              />
            </div>
          </div>

          <div>
            <label className={LABEL_STYLE}>Description</label>
            <div className="relative group">
              <div className="absolute left-3.5 top-1/2 -translate-y-1/2 text-text-500 group-focus-within:text-brand-500 transition-colors">
                <AlignLeft size={16} />
              </div>
              <input
                type="text"
                maxLength={500}
                value={stateDescription}
                className={INPUT_STYLE}
                onChange={(e) => setDescription(e.target.value)}
              />
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-4 bg-surface-50 border-t border-border-200 flex items-center justify-between gap-3">
          <button
            onClick={async () => {
              const idCheck = validateId(BookingID, 'Booking ID');
              if (!idCheck.isValid) {
                setErrorMessage(idCheck.error);
                setErrorPopup(true);
                return;
              }
              await fetchData.deleteBooking(idCheck.value);
              onClose();
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-lg bg-danger-bg text-danger-text border border-danger-border text-xs font-semibold hover:bg-danger-text hover:text-white transition-colors"
          >
            <Trash2 size={14} />
            Delete
          </button>

          <div className="flex items-center gap-2">
            <button
              onClick={onClose}
              className="px-4 py-2.5 rounded-lg text-sm font-semibold text-text-700 bg-surface-0 border border-border-300 hover:bg-surface-100 transition-colors"
            >
              Cancel
            </button>
            <button
              onClick={async () => {
                const titleCheck = validateBookingTitle(bookingTitle);
                if (!titleCheck.isValid) {
                  setErrorMessage(titleCheck.error);
                  setErrorPopup(true);
                  return;
                }

                const descCheck = validateBookingDescription(stateDescription);
                if (!descCheck.isValid) {
                  setErrorMessage(descCheck.error);
                  setErrorPopup(true);
                  return;
                }

                const idCheck = validateId(BookingID, 'Booking ID');
                if (!idCheck.isValid) {
                  setErrorMessage(idCheck.error);
                  setErrorPopup(true);
                  return;
                }

                await fetchData.updateBooking(idCheck.value, titleCheck.value, descCheck.value);
                onClose();
              }}
              className={`px-4 py-2.5 text-sm font-semibold rounded-lg transition-all ${
                isSuccess ? 'bg-brand-600 hover:bg-brand-700' : 'bg-danger-text hover:bg-danger-text/90'
              } text-white`}
            >
              Save Changes
            </button>
          </div>
        </div>
      </div>

      <ErrorPopup
        isOpen={errorPopUp}
        message={errorMessage}
        onClose={() => setErrorPopup(false)}
      />
    </div>
  );
}

export default PopUp;
