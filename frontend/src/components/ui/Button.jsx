import React from 'react';

/**
 * Brand Button component using Forest Green primary actions and sage-tinted neutral controls.
 */
export function Button({
  children,
  variant = 'primary', //'primary' |'secondary' |'outline' |'ghost' |'danger'
  size = 'md', //'sm' |'md' |'lg'
  isLoading = false,
  disabled = false,
  icon: Icon,
  className = '',
  type = 'button',
  onClick,
  ...props
}) {
  const baseStyles = "inline-flex items-center justify-center font-semibold tracking-tight border transition-all duration-150 active:translate-y-[1px] disabled:opacity-50 disabled:pointer-events-none focus:outline-none";

  const variants = {
    primary: "bg-brand-600 hover:bg-brand-700 text-white border-brand-600",
    secondary: "bg-surface-0 hover:bg-surface-100 text-text-700 border-border-300",
    outline: "bg-transparent hover:bg-brand-50 text-brand-500 border-brand-500 hover:text-brand-600",
    ghost: "bg-transparent hover:bg-surface-100 text-text-700 hover:text-text-900 border-transparent",
    danger: "bg-danger-text hover:bg-danger-text/90 text-white border-danger-text",
  };

  const sizes = {
    sm: "px-3 py-1.5 text-xs rounded-md gap-1.5",
    md: "px-4 py-2 text-sm rounded-lg gap-2",
    lg: "px-6 py-3 text-base rounded-xl gap-2.5",
  };

  return (
    <button
      type={type}
      disabled={disabled || isLoading}
      onClick={onClick}
      className={`${baseStyles} ${variants[variant] || variants.primary} ${sizes[size] || sizes.md} ${className}`}
      {...props}
    >
      {isLoading ? (
        <span className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin shrink-0" />
      ) : Icon ? (
        <Icon size={size === 'sm' ? 14 : size === 'lg' ? 18 : 16} className="shrink-0" />
      ) : null}
      <span>{children}</span>
    </button>
  );
}

export default Button;
