import React, { useState, useEffect } from 'react';
import { ChevronDown, Repeat, X, BookOpen, AlignLeft, Calendar, Clock } from 'lucide-react';
import fetchData from '../DAL/FetchData';
import ErrorPopup from './ErrorPopUp';
import {
  validateBookingTitle,
  validateBookingDescription,
  validateRecurrenceLength,
  validateRecurrenceFrequency,
  validateId,
  validateDate,
  validateTimeDuration
} from '../lib/validation';

const INPUT_STYLE = `
  w-full pl-10 pr-3.5 py-2.5 bg-surface-0 border border-border-200 hover:border-border-300
  rounded-lg focus:border-brand-500
  outline-none transition-all duration-150 text-sm
  text-text-900 placeholder:text-text-500
`;

const LABEL_STYLE = "block text-xs font-semibold text-text-700 mb-1.5";

function PopUp({ isOpen, onClose, type = 'success', title = "New Booking", roomID, timeDuration, bookingDate }) {
  const isSuccess = type === 'success';
  const [description, setDescription] = useState('');
  const [bookingTitle, setTitle] = useState('');
  const [isRecurring, setIsRecurring] = useState(false);
  const [frequency, setFrequency] = useState('');
  const [recurrenceLength, setRecurrenceLength] = useState(4);
  const [monthlyType, setMonthlyType] = useState('fixed');
  const [monthlyOrdinal, setMonthlyOrdinal] = useState(1);
  const [monthlyWeekday, setMonthlyWeekday] = useState(1);
  const [skipWeekends, setSkipWeekends] = useState(false);
  const [errorPopUp, setErrorPopup] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  const ordinals = [
    { label: "1st", value: 1 },
    { label: "2nd", value: 2 },
    { label: "3rd", value: 3 },
    { label: "4th", value: 4 }
  ];

  const weekdays = { 0: 'Sunday', 1: 'Monday', 2: 'Tuesday', 3: 'Wednesday', 4: 'Thursday', 5: 'Friday', 6: 'Saturday' };

  useEffect(() => {
    if (bookingDate) {
      const dateObj = new Date(bookingDate);
      const dayIndex = dateObj.getDay();
      const dayOfMonth = dateObj.getDate();
      const weekNum = Math.ceil(dayOfMonth / 7);

      setMonthlyWeekday(dayIndex);
      setMonthlyOrdinal(weekNum > 4 ? 4 : weekNum);
    }
  }, [bookingDate]);

  if (!isOpen) return null;

  const formattedDate = bookingDate
    ? new Date(bookingDate + 'T12:00:00').toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })
    : '';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-text-900/45">
      <div className="bg-surface-0 rounded-2xl max-w-md w-full border border-border-200 overflow-hidden animate-slide-up">
        {/* Header */}
        <div className="px-6 py-4 border-b border-brand-700 flex items-center justify-between bg-brand-600 text-white">
          <div>
            <h3 className="text-lg font-bold text-white tracking-tight">
              {title}
            </h3>
            {(formattedDate || timeDuration) && (
              <div className="flex items-center gap-3 mt-1 text-xs font-medium text-brand-200">
                {formattedDate && (
                  <span className="inline-flex items-center gap-1">
                    <Calendar size={12} />
                    {formattedDate}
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
            onClick={() => onClose()}
            className="p-1.5 rounded-lg hover:bg-white/15 transition-colors text-brand-200 hover:text-white"
            aria-label="Close"
          >
            <X size={18} />
          </button>
        </div>

        {/* Form Body */}
        <div className="p-6 space-y-5 max-h-[70vh] overflow-y-auto">
          <div>
            <label className={LABEL_STYLE}>Booking Title</label>
            <div className="relative group">
              <div className="absolute left-3.5 top-1/2 -translate-y-1/2 text-text-500 group-focus-within:text-brand-500 transition-colors">
                <BookOpen size={16} />
              </div>
              <input
                type="text"
                placeholder="e.g. Year 8 Maths"
                required
                maxLength={100}
                value={bookingTitle}
                className={INPUT_STYLE}
                onChange={(e) => setTitle(e.target.value)}
              />
            </div>
          </div>

          <div>
            <label className={LABEL_STYLE}>Description <span className="text-text-500 font-normal">(optional)</span></label>
            <div className="relative group">
              <div className="absolute left-3.5 top-1/2 -translate-y-1/2 text-text-500 group-focus-within:text-brand-500 transition-colors">
                <AlignLeft size={16} />
              </div>
              <input
                type="text"
                placeholder="e.g. End of unit assessment"
                maxLength={500}
                value={description}
                className={INPUT_STYLE}
                onChange={(e) => setDescription(e.target.value)}
              />
            </div>
          </div>

          {/* Recurring Toggle Section */}
          <div className="space-y-3">
            <button
              type="button"
              onClick={() => setIsRecurring(!isRecurring)}
              className={`w-full p-3.5 rounded-xl border transition-all flex items-center justify-between ${
                isRecurring
                  ? 'border-brand-500 bg-brand-50'
                  : 'border-border-200 bg-surface-50 hover:border-border-300'
              }`}
            >
              <div className="flex items-center gap-3">
                <div className={`p-2 rounded-lg transition-colors ${isRecurring ? 'bg-brand-600 text-white' : 'bg-surface-0 border border-border-200 text-text-500'}`}>
                  <Repeat size={16} />
                </div>
                <div className="text-left">
                  <p className="font-semibold text-text-900 text-xs">Recurring Booking</p>
                  <p className="text-[11px] text-text-500">Repeat this reservation as a series</p>
                </div>
              </div>
              <div className={`h-5 w-9 rounded-full relative transition-colors ${isRecurring ? 'bg-brand-600' : 'bg-border-300'}`}>
                <div className={`absolute top-0.5 bg-surface-0 h-4 w-4 rounded-full transition-all ${isRecurring ? 'left-4.5' : 'left-0.5'}`} />
              </div>
            </button>

            {isRecurring && (
              <div className="space-y-4 p-4 bg-surface-50 rounded-xl border border-border-200">
                <div>
                  <label className="block text-[11px] font-semibold text-text-500 uppercase tracking-wider mb-2">Repeat Pattern</label>
                  <div className="grid grid-cols-3 gap-1.5 bg-surface-0 p-1 rounded-lg border border-border-200">
                    {['Daily', 'Weekly', 'Monthly'].map((freq) => (
                      <button
                        type="button"
                        key={freq}
                        onClick={() => setFrequency(freq)}
                        className={`py-1.5 rounded-md font-semibold text-xs transition-all ${
                          frequency === freq
                            ? 'bg-brand-600 text-white'
                            : 'text-text-500 hover:text-text-900 hover:bg-surface-100'
                        }`}
                      >
                        {freq}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Monthly Selection */}
                {frequency === 'Monthly' && (
                  <div className="space-y-2">
                    <button
                      type="button"
                      onClick={() => setMonthlyType('fixed')}
                      className={`w-full flex items-center gap-3 p-2.5 rounded-lg border text-left transition-all ${
                        monthlyType === 'fixed'
                          ? 'border-brand-500 bg-brand-50 text-brand-700'
                          : 'border-border-200 bg-surface-0 hover:bg-surface-100 text-text-700'
                      }`}
                    >
                      <div className={`w-4 h-4 rounded-full border-2 flex items-center justify-center shrink-0 ${monthlyType === 'fixed' ? 'border-brand-600' : 'border-border-300'}`}>
                        {monthlyType === 'fixed' && <div className="w-2 h-2 rounded-full bg-brand-600" />}
                      </div>
                      <span className="text-xs font-medium">Monthly on day {new Date(bookingDate).getDate()}</span>
                    </button>

                    <div className={`rounded-lg border transition-all ${monthlyType === 'ordinal' ? 'border-brand-500 bg-brand-50' : 'border-border-200 bg-surface-0'}`}>
                      <button
                        type="button"
                        onClick={() => setMonthlyType('ordinal')}
                        className="w-full flex items-center gap-3 p-2.5 text-left text-text-700"
                      >
                        <div className={`w-4 h-4 rounded-full border-2 flex items-center justify-center shrink-0 ${monthlyType === 'ordinal' ? 'border-brand-600' : 'border-border-300'}`}>
                          {monthlyType === 'ordinal' && <div className="w-2 h-2 rounded-full bg-brand-600" />}
                        </div>
                        <span className="text-xs font-medium">Every month on the:</span>
                      </button>

                      {monthlyType === 'ordinal' && (
                        <div className="px-2.5 pb-2.5 flex gap-2">
                          <div className="flex-1 relative">
                            <select
                              value={monthlyOrdinal}
                              onChange={(e) => setMonthlyOrdinal(parseInt(e.target.value))}
                              className="w-full appearance-none bg-surface-0 border border-brand-200 rounded-md p-2 pr-7 text-xs font-semibold text-brand-600 outline-none focus:border-brand-500"
                            >
                              {ordinals.map(o => (
                                <option key={o.value} value={o.value}>{o.label}</option>
                              ))}
                            </select>
                            <ChevronDown size={13} className="absolute right-2 top-1/2 -translate-y-1/2 text-brand-500 pointer-events-none" />
                          </div>
                          <div className="flex-[1.5] relative">
                            <select
                              value={monthlyWeekday}
                              onChange={(e) => setMonthlyWeekday(parseInt(e.target.value))}
                              className="w-full appearance-none bg-surface-0 border border-brand-200 rounded-md p-2 pr-7 text-xs font-semibold text-brand-600 outline-none focus:border-brand-500"
                            >
                              {Object.entries(weekdays).map(([key, value]) => (
                                <option key={key} value={key}>{value}</option>
                              ))}
                            </select>
                            <ChevronDown size={13} className="absolute right-2 top-1/2 -translate-y-1/2 text-brand-500 pointer-events-none" />
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {/* Skip Weekends Toggle */}
                {frequency && (
                  <label
                    className={`flex items-center gap-3 p-2.5 rounded-lg border cursor-pointer transition-all ${
                      skipWeekends
                        ? 'bg-brand-50 border-brand-500'
                        : 'bg-surface-0 border-border-200 hover:bg-surface-100'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={skipWeekends}
                      onChange={(e) => setSkipWeekends(e.target.checked)}
                      className="sr-only"
                    />
                    <div className={`w-9 h-5 rounded-full relative transition-colors ${skipWeekends ? 'bg-brand-600' : 'bg-border-300'}`}>
                      <div className={`absolute top-0.5 bg-surface-0 h-4 w-4 rounded-full transition-all ${skipWeekends ? 'left-4.5' : 'left-0.5'}`} />
                    </div>
                    <span className={`text-xs font-semibold ${skipWeekends ? 'text-brand-700' : 'text-text-700'}`}>
                      Skip Weekends
                    </span>
                    <span className={`ml-auto text-[10px] font-medium px-2 py-0.5 rounded-md ${
                      skipWeekends ? 'bg-brand-200/40 text-brand-700' : 'bg-surface-100 text-text-500'
                    }`}>
                      Mon–Fri
                    </span>
                  </label>
                )}

                <div className="flex items-center justify-between gap-4">
                  <label className="text-xs font-semibold text-text-700">Occurrences (1–52)</label>
                  <input
                    type="number"
                    value={recurrenceLength}
                    onChange={(e) => setRecurrenceLength(e.target.value)}
                    className="w-24 text-center py-1.5 px-2.5 rounded-lg border border-border-200 bg-surface-0 font-semibold text-sm text-text-900 focus:border-brand-500 outline-none"
                    min="1"
                    max="52"
                    step="1"
                  />
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-4 bg-surface-50 border-t border-border-200 flex items-center justify-end gap-2.5">
          <button
            onClick={() => onClose()}
            className="px-4 py-2.5 rounded-lg text-sm font-semibold text-text-700 bg-surface-0 border border-border-300 hover:bg-surface-100 transition-colors"
          >
            Cancel
          </button>
          <button
            onClick={async () => {
              const idCheck = validateId(roomID, 'Room ID');
              if (!idCheck.isValid) {
                setErrorPopup(true);
                setErrorMessage(idCheck.error);
                return;
              }

              const dateCheck = validateDate(bookingDate, 'Booking date');
              if (!dateCheck.isValid) {
                setErrorPopup(true);
                setErrorMessage(dateCheck.error);
                return;
              }

              const durationCheck = validateTimeDuration(timeDuration);
              if (!durationCheck.isValid) {
                setErrorPopup(true);
                setErrorMessage(durationCheck.error);
                return;
              }

              const titleCheck = validateBookingTitle(bookingTitle);
              if (!titleCheck.isValid) {
                setErrorPopup(true);
                setErrorMessage(titleCheck.error);
                return;
              }

              const descCheck = validateBookingDescription(description);
              if (!descCheck.isValid) {
                setErrorPopup(true);
                setErrorMessage(descCheck.error);
                return;
              }

              let booked = true;

              if (isRecurring) {
                const freqCheck = validateRecurrenceFrequency(frequency, true);
                if (!freqCheck.isValid) {
                  setErrorPopup(true);
                  setErrorMessage(freqCheck.error);
                  return;
                }

                const recCheck = validateRecurrenceLength(recurrenceLength);
                if (!recCheck.isValid) {
                  setErrorPopup(true);
                  setErrorMessage(recCheck.error);
                  return;
                }

                if (frequency === 'Monthly') {
                  booked = await fetchData.createMonthlyRecurringBooking(
                    descCheck.value, roomID, bookingDate, timeDuration, titleCheck.value,
                    freqCheck.value, recCheck.value, monthlyOrdinal, monthlyWeekday, monthlyType, skipWeekends
                  );
                  if (!booked.isValid) {
                    setErrorPopup(true);
                    setErrorMessage(`Booking could not be created. ${booked.error}`);
                    return;
                  }
                  onClose(null, true);
                } else {
                  booked = await fetchData.createRecurringBooking(
                    descCheck.value, roomID, bookingDate, timeDuration, titleCheck.value,
                    freqCheck.value, recCheck.value, skipWeekends
                  );
                  if (!booked || !booked.isValid) {
                    setErrorPopup(true);
                    setErrorMessage(`Booking could not be created. ${booked?.error || 'Have any of these dates already been booked? '}`);
                    return;
                  }
                  onClose(null, true);
                }
              } else {
                const result = await fetchData.createBooking(descCheck.value, roomID, bookingDate, timeDuration, titleCheck.value);
                if (!result || !result.isValid) {
                  setErrorPopup(true);
                  setErrorMessage(`Booking could not be created. ${result?.error || 'Please try again.'}`);
                  return;
                }
                onClose(null, true);
              }
            }}
            className={`px-5 py-2.5 text-sm font-semibold rounded-lg transition-all ${
              isSuccess ? 'bg-brand-600 hover:bg-brand-700' : 'bg-danger-text hover:bg-danger-text/90'
            } text-white`}
          >
            {isSuccess ? 'Confirm Booking' : 'Try Again'}
          </button>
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
