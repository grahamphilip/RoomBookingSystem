import React from 'react';
import { STATUS_BADGE_STYLES } from '../../constants/statusStyles';

/**
 * Clean, high-contrast status Badge component aligned with the Forest Green & White brand system.
 */
export function Badge({
  children,
  variant = 'default', //'default' |'brand' |'accent' |'confirmed' |'pending' |'cancelled' |'rescheduled' |'amber' |'emerald' |'crimson' |'sky' |'slate'
  size = 'md', //'sm' |'md'
  icon: Icon,
  className = '',
}) {
  const base = "inline-flex items-center font-medium uppercase tracking-wider border rounded-md transition-all";

  const variants = {
    default: "bg-surface-100 text-text-700 border-border-200",
    brand: "bg-brand-50 text-brand-600 border-brand-200",
    accent: "bg-accent-50 text-accent-600 border-warning-border",
    confirmed: STATUS_BADGE_STYLES.confirmed,
    pending: STATUS_BADGE_STYLES.pending,
    cancelled: STATUS_BADGE_STYLES.cancelled,
    rescheduled: STATUS_BADGE_STYLES.rescheduled,
    emerald: STATUS_BADGE_STYLES.confirmed,
    amber: STATUS_BADGE_STYLES.pending,
    crimson: STATUS_BADGE_STYLES.cancelled,
    sky: STATUS_BADGE_STYLES.rescheduled,
    slate: "bg-surface-50 text-text-500 border-border-200",
  };

  const sizes = {
    sm: "px-1.5 py-0.5 text-[10px] gap-1",
    md: "px-2.5 py-1 text-[11px] gap-1.5",
  };

  return (
    <span className={`${base} ${variants[variant] || variants.default} ${sizes[size] || sizes.md} ${className}`}>
      {Icon && <Icon size={size === 'sm' ? 10 : 12} className="shrink-0" />}
      <span>{children}</span>
    </span>
  );
}

export default Badge;
