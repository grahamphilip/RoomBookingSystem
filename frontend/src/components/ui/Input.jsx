import React from 'react';

/**
 * Clean, accessible Input, Select, and Textarea components aligned with the Forest Green & White palette.
 */
export function Input({
  label,
  error,
  icon: Icon,
  className = '',
  id,
  type = 'text',
  ...props
}) {
  const inputId = id || (label ? label.toLowerCase().replace(/\s+/g, '-') : undefined);

  return (
    <div className="flex flex-col gap-1.5 w-full">
      {label && (
        <label htmlFor={inputId} className="text-xs font-semibold tracking-wide uppercase text-text-700">
          {label}
        </label>
      )}
      <div className="relative flex items-center w-full">
        {Icon && (
          <div className="absolute left-3.5 text-text-500 pointer-events-none flex items-center justify-center">
            <Icon size={16} />
          </div>
        )}
        <input
          id={inputId}
          type={type}
          className={`w-full bg-surface-0 text-text-900 placeholder:text-text-500 border border-border-200 hover:border-border-300 rounded-lg px-3.5 py-2.5 text-sm font-sans outline-none transition-all duration-150 focus:border-brand-500 ${Icon ? 'pl-10' : ''} ${error ? 'border-danger-text' : ''} ${className}`}
          {...props}
        />
      </div>
      {error && (
        <span className="text-[11px] font-sans text-danger-text tracking-tight flex items-center gap-1">
          {error}
        </span>
      )}
    </div>
  );
}

export function Select({
  label,
  error,
  icon: Icon,
  children,
  className = '',
  id,
  ...props
}) {
  const selectId = id || (label ? label.toLowerCase().replace(/\s+/g, '-') : undefined);

  return (
    <div className="flex flex-col gap-1.5 w-full">
      {label && (
        <label htmlFor={selectId} className="text-xs font-semibold tracking-wide uppercase text-text-700">
          {label}
        </label>
      )}
      <div className="relative flex items-center w-full">
        {Icon && (
          <div className="absolute left-3.5 text-text-500 pointer-events-none flex items-center justify-center">
            <Icon size={16} />
          </div>
        )}
        <select
          id={selectId}
          className={`w-full bg-surface-0 text-text-900 border border-border-200 hover:border-border-300 rounded-lg px-3.5 py-2.5 text-sm font-sans outline-none transition-all duration-150 focus:border-brand-500 cursor-pointer ${Icon ? 'pl-10' : ''} ${error ? 'border-danger-text' : ''} ${className}`}
          {...props}
        >
          {children}
        </select>
      </div>
      {error && (
        <span className="text-[11px] font-sans text-danger-text tracking-tight">
          {error}
        </span>
      )}
    </div>
  );
}

export function Textarea({
  label,
  error,
  className = '',
  id,
  rows = 3,
  ...props
}) {
  const areaId = id || (label ? label.toLowerCase().replace(/\s+/g, '-') : undefined);

  return (
    <div className="flex flex-col gap-1.5 w-full">
      {label && (
        <label htmlFor={areaId} className="text-xs font-semibold tracking-wide uppercase text-text-700">
          {label}
        </label>
      )}
      <textarea
        id={areaId}
        rows={rows}
        className={`w-full bg-surface-0 text-text-900 placeholder:text-text-500 border border-border-200 hover:border-border-300 rounded-lg px-3.5 py-2.5 text-sm font-sans outline-none transition-all duration-150 focus:border-brand-500 resize-none ${error ? 'border-danger-text' : ''} ${className}`}
        {...props}
      />
      {error && (
        <span className="text-[11px] font-sans text-danger-text tracking-tight">
          {error}
        </span>
      )}
    </div>
  );
}

export default Input;
